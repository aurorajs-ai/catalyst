import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { map, of, Subject, take } from 'rxjs';
import { vi } from 'vitest';
import { ManualHelpPanel } from './manual-help-panel.component';
import { ManualHelpService } from './manual-help.service';
import type { Tour } from './manual-tour';
import { TourRunnerService } from './manual-tour-runner.service';

const CHAPTERS: Record<string, unknown> = {
  'iam.users': {
    id: 'iam.users',
    title: 'Users',
    sections: [
      {
        id: 'iam.users--create',
        title: 'Create a user',
        html: '<p>Press the button</p><p><a href="/manual/iam.roles">roles</a></p>',
      },
    ],
  },
  'iam.roles': {
    id: 'iam.roles',
    title: 'Roles',
    sections: [{ id: 'iam.roles--list', title: 'List', html: '<p>Roles list</p>' }],
  },
};

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const SEARCH_LABEL = 'Search the manual';

// Resolves only when `release` emits, like the HTTP loader whose scope file arrives after the sheet opened.
const release = new Subject<void>();

class DeferredLoader implements TranslocoLoader {
  getTranslation() {
    return release.pipe(
      take(1),
      map(() => ({ search: { Label: SEARCH_LABEL } })),
    );
  }
}

@Component({
  imports: [ManualHelpPanel],
  template: `
    <au-manual-help-panel />
  `,
})
class ScreenHost {}

@Component({ template: '' })
class Blank {}

async function setup(loader: new () => TranslocoLoader = EmptyLoader) {
  const query = vi.fn((options: { variables: { id?: string } }) => {
    const chapter = CHAPTERS[options.variables.id ?? ''];
    return chapter
      ? of({ data: { manualChapter: chapter } })
      : of({ data: undefined, error: new Error('not found') });
  });

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('account-1'),
          metaList: () => signal([]),
          addMetaItems: vi.fn(),
        },
      },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader,
      }),
      provideRouter([{ path: 'iam/users', component: Blank }]),
    ],
  });

  const router = TestBed.inject(Router);
  await router.navigateByUrl('/iam/users');
  const fixture = TestBed.createComponent(ScreenHost);
  fixture.detectChanges();
  await fixture.whenStable();
  return { fixture, router, help: TestBed.inject(ManualHelpService), query };
}

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await fixture.whenStable();
}

const overlay = () => document.body.querySelector('.cdk-overlay-container') as HTMLElement;

describe('ManualHelpPanel', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('renders nothing until a chapter is requested', async () => {
    const { query } = await setup();

    expect(overlay()?.querySelector('[data-testid="manual-help-panel"]') ?? null).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it('opens without a chapter for a search: search box focused, no chapter content', async () => {
    const { fixture, help, query } = await setup();

    help.openSearch();
    await settle(fixture);

    const panel = overlay().querySelector('[data-testid="manual-help-panel"]');
    const input = panel?.querySelector('[data-testid="manual-search-input"]');
    expect(panel).not.toBeNull();
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);
    expect(panel?.querySelector('[data-testid="manual-not-found"]')).toBeNull();
    expect(panel?.querySelector('section')).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it('focuses the search box even when the translation scope arrives after the sheet opened', async () => {
    const { fixture, help } = await setup(DeferredLoader);

    help.openSearch();
    await settle(fixture);
    release.next();
    await settle(fixture);

    const input = overlay().querySelector('[data-testid="manual-search-input"]');
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);
  });

  it('has the search label ready when the panel opens after the scope arrived at startup', async () => {
    const { fixture, help } = await setup(DeferredLoader);

    release.next();
    await settle(fixture);
    help.openSearch();
    await settle(fixture);

    const input = overlay().querySelector('[data-testid="manual-search-input"]');
    expect(document.activeElement).toBe(input);
    expect(input?.getAttribute('aria-label')).toBe(SEARCH_LABEL);
  });

  it('opens with the chapter of the given id, in a side panel', async () => {
    const { fixture, help, query } = await setup();

    help.openHelp('iam.users');
    await settle(fixture);

    const panel = overlay().querySelector('[data-testid="manual-help-panel"]');
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toContain('Users');
    expect(panel?.querySelector('#iam\\.users--create p')?.textContent).toBe('Press the button');
    expect(query.mock.calls[0][0].variables.id).toBe('iam.users');
  });

  it('does not leave the current screen', async () => {
    const { fixture, router, help } = await setup();

    help.openHelp('iam.users');
    await settle(fixture);

    expect(router.url).toBe('/iam/users');
  });

  it('opens the chapter of an internal link in the same panel, never leaving the screen', async () => {
    const { fixture, router, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);

    overlay().querySelector<HTMLAnchorElement>('[data-testid="manual-help-panel"] a')!.click();
    await settle(fixture);

    const panel = overlay().querySelector('[data-testid="manual-help-panel"]');
    expect(help.chapterId()).toBe('iam.roles');
    expect(panel?.textContent).toContain('Roles list');
    expect(router.url).toBe('/iam/users');
  });

  it('shows the not-found state and no content for a chapter the backend refuses', async () => {
    const { fixture, help } = await setup();

    help.openHelp('hr.payroll');
    await settle(fixture);

    const panel = overlay().querySelector('[data-testid="manual-help-panel"]');
    expect(panel?.querySelector('[data-testid="manual-not-found"]')).not.toBeNull();
    expect(panel?.querySelector('section')).toBeNull();
  });

  it('closes when close() is called', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);

    help.close();
    await settle(fixture);

    expect(help.chapterId()).toBeNull();
    expect(overlay().querySelector('[data-testid="manual-help-panel"]')).toBeNull();
  });
  describe('replay the tour', () => {
    const LISTS_TOUR: Tour = {
      id: 'general.list',
      title: 'Lists',
      screen: 'list',
      steps: [{ target: 'table', title: 't', text: 'd' }],
    };
    const USERS_TOUR: Tour = {
      id: 'iam.users',
      title: 'Users',
      screen: null,
      steps: [{ target: 'iam.users.table', title: 't', text: 'd' }],
    };
    const buttons = () => [
      ...overlay().querySelectorAll<HTMLButtonElement>('[data-testid="manual-replay-tour"]'),
    ];

    afterEach(() => document.body.replaceChildren());

    it('offers no replay when the current screen has no applicable tour', async () => {
      const { fixture, help } = await setup();

      help.openHelp('iam.users');
      await settle(fixture);

      expect(buttons()).toEqual([]);
    });

    it('offers no replay for a general tour whose anchor role is not on the screen', async () => {
      const { fixture, help } = await setup();
      TestBed.inject(TourRunnerService).register([LISTS_TOUR]);

      help.openHelp('iam.users');
      await settle(fixture);

      expect(buttons()).toEqual([]);
    });

    it('shows no "Guided tours" section when no tour applies', async () => {
      const { fixture, help } = await setup();

      help.openHelp('iam.users');
      await settle(fixture);

      expect(overlay().querySelector('[data-testid="manual-guided-tours"]')).toBeNull();
    });

    it('lists the tours in a "Guided tours" section below the search box, with no chapter too', async () => {
      const { fixture, help } = await setup();
      const anchor = document.createElement('div');
      anchor.setAttribute('data-tour', 'iam.users.table');
      document.body.append(anchor);
      TestBed.inject(TourRunnerService).register([LISTS_TOUR, USERS_TOUR]);

      help.openSearch();
      await settle(fixture);

      const section = overlay().querySelector('[data-testid="manual-guided-tours"]')!;
      const input = overlay().querySelector('[data-testid="manual-search-input"]')!;
      expect(section).not.toBeNull();
      expect(section.textContent).toContain('manual.help.GuidedTours');
      expect(section.querySelectorAll('[data-testid="manual-replay-tour"]')).toHaveLength(2);
      expect(
        input.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        overlay().querySelector('hlm-sheet-header [data-testid="manual-replay-tour"]'),
      ).toBeNull();
    });

    it('shows one button per applicable tour, labelled with its title', async () => {
      const { fixture, help } = await setup();
      const anchor = document.createElement('div');
      anchor.setAttribute('data-tour', 'iam.users.table');
      document.body.append(anchor);
      TestBed.inject(TourRunnerService).register([LISTS_TOUR, USERS_TOUR]);

      help.openHelp('iam.users');
      await settle(fixture);

      expect(buttons()).toHaveLength(2);
      expect(buttons()[0].textContent).toContain('Lists');
      expect(buttons()[1].textContent).toContain('Users');
    });

    it('closes the panel and replays only the tour that was chosen', async () => {
      const { fixture, help } = await setup();
      const anchor = document.createElement('div');
      anchor.setAttribute('data-tour', 'iam.users.table');
      document.body.append(anchor);
      const runner = TestBed.inject(TourRunnerService);
      const replay = vi.spyOn(runner, 'replay').mockReturnValue(true);
      runner.register([LISTS_TOUR, USERS_TOUR]);

      help.openHelp('iam.users');
      await settle(fixture);
      buttons()[1].click();
      await settle(fixture);

      expect(replay).toHaveBeenCalledTimes(1);
      expect(replay).toHaveBeenCalledWith(USERS_TOUR);
      expect(help.isOpen()).toBe(false);
    });
  });
});
