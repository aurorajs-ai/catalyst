import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ManualHelpPanel } from './manual-help-panel.component';
import { ManualHelpService } from './manual-help.service';

const RESULTS: Record<string, unknown[]> = {
  roles: [
    {
      id: 'iam.roles--assign',
      chapterId: 'iam.roles',
      title: 'Assign a role',
      route: '/iam/roles',
      excerpt: 'Pick the role',
    },
  ],
};

const CHAPTERS: Record<string, unknown> = {
  'iam.users': {
    id: 'iam.users',
    title: 'Users',
    sections: [
      {
        id: 'iam.users--create',
        title: 'Create a user',
        html: '<p>Users body</p><p><a href="/manual/iam.roles#iam.roles--list">roles</a> <a href="/manual/iam.forms">forms</a></p>',
      },
    ],
  },
  'iam.roles': {
    id: 'iam.roles',
    title: 'Roles',
    sections: [
      { id: 'iam.roles--list', title: 'List', html: '<p>Roles list</p>' },
      { id: 'iam.roles--assign', title: 'Assign a role', html: '<p>Roles assign</p>' },
    ],
  },
  'iam.forms': {
    id: 'iam.forms',
    title: 'Forms',
    sections: [{ id: 'iam.forms--save', title: 'Save', html: '<p>Forms body</p>' }],
  },
};

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

@Component({
  imports: [ManualHelpPanel],
  template: `
    <au-manual-help-panel />
  `,
})
class ScreenHost {}

const operationName = (options: { query: { definitions: readonly unknown[] } }) =>
  (options.query.definitions[0] as { name: { value: string } }).name.value;

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await fixture.whenStable();
  }
}

async function setup() {
  const query = vi.fn(
    (options: {
      query: { definitions: readonly unknown[] };
      variables: { query?: string; id?: string };
    }) =>
      operationName(options) === 'ManualSearch'
        ? of({ data: { manualSearch: RESULTS[options.variables.query ?? ''] ?? [] } })
        : of({ data: { manualChapter: CHAPTERS[options.variables.id ?? ''] } }),
  );
  const mutate = vi.fn(() => of({ data: { manualReportSearchNoClick: true } }));

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query, mutate } },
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
        loader: EmptyLoader,
      }),
    ],
  });

  const fixture = TestBed.createComponent(ScreenHost);
  fixture.detectChanges();
  await fixture.whenStable();
  return { fixture, help: TestBed.inject(ManualHelpService), mutate };
}

const panel = () =>
  document.body.querySelector('.cdk-overlay-container [data-testid="manual-help-panel"]')!;

const button = (testId: string) =>
  panel().querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!;

async function search(fixture: Parameters<typeof settle>[0], text: string) {
  const input = panel().querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!;
  input.value = text;
  input.dispatchEvent(new Event('input'));
  panel().querySelector('form')!.dispatchEvent(new Event('submit'));
  await settle(fixture);
}

describe('ManualHelpPanel navigation', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const originalScrollTo = Element.prototype.scrollTo;

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    Element.prototype.scrollTo = originalScrollTo;
    TestBed.resetTestingModule();
    document.body.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('opens a search result at its section: chapter shown and section scrolled into view', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    await search(fixture, 'roles');

    panel().querySelector<HTMLElement>('[data-testid="manual-search-result"]')!.click();
    await settle(fixture);

    expect(help.location()).toEqual({ chapterId: 'iam.roles', sectionId: 'iam.roles--assign' });
    expect(panel().textContent).toContain('Roles assign');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(panel().querySelector('#iam\\.roles--assign'));
  });

  it('scrolls to the section of a link followed inside a chapter', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);

    panel()
      .querySelector<HTMLAnchorElement>('a[href="/manual/iam.roles#iam.roles--list"]')!
      .click();
    await settle(fixture);

    expect(scrollIntoView.mock.contexts.at(-1)).toBe(panel().querySelector('#iam\\.roles--list'));
  });

  it('pushes a history entry per followed link, and back and forward walk them', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);

    panel().querySelector<HTMLAnchorElement>('a[href="/manual/iam.forms"]')!.click();
    await settle(fixture);
    expect(panel().textContent).toContain('Forms body');

    button('manual-help-back').click();
    await settle(fixture);
    expect(panel().textContent).toContain('Users body');

    button('manual-help-forward').click();
    await settle(fixture);
    expect(panel().textContent).toContain('Forms body');
  });

  it('disables back and forward at the ends of the history', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    expect(button('manual-help-back').disabled).toBe(true);
    expect(button('manual-help-forward').disabled).toBe(true);

    panel().querySelector<HTMLAnchorElement>('a[href="/manual/iam.forms"]')!.click();
    await settle(fixture);
    expect(button('manual-help-back').disabled).toBe(false);
    expect(button('manual-help-forward').disabled).toBe(true);

    button('manual-help-back').click();
    await settle(fixture);
    expect(button('manual-help-back').disabled).toBe(true);
    expect(button('manual-help-forward').disabled).toBe(false);
  });

  it('does not make the list of results a history entry: back skips it', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    await search(fixture, 'roles');
    expect(panel().querySelector('[data-testid="manual-search-result"]')).not.toBeNull();
    // Results alone push nothing.
    expect(button('manual-help-back').disabled).toBe(true);

    panel().querySelector<HTMLElement>('[data-testid="manual-search-result"]')!.click();
    await settle(fixture);
    button('manual-help-back').click();
    await settle(fixture);

    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().textContent).toContain('Users body');
  });

  it('restores the chapter when the clear button empties the search', async () => {
    const { fixture, help, mutate } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    await search(fixture, 'roles');
    expect(panel().textContent).not.toContain('Users body');

    panel().querySelector<HTMLButtonElement>('button[aria-label="ClearSearch"]')!.click();
    await settle(fixture);

    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().textContent).toContain('Users body');
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('restores the chapter when the user deletes the text of the search box', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    await search(fixture, 'roles');

    const input = panel().querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    await settle(fixture);

    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().textContent).toContain('Users body');
  });

  it('shows the empty panel again when clearing a search made with no chapter', async () => {
    const { fixture, help } = await setup();
    help.openSearch();
    await settle(fixture);
    await search(fixture, 'roles');

    panel().querySelector<HTMLButtonElement>('button[aria-label="ClearSearch"]')!.click();
    await settle(fixture);

    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().querySelector('section')).toBeNull();
    expect(panel().querySelector('au-manual-chapter-content')).toBeNull();
  });

  it('hides the results and shows the previous chapter when back is pressed while they are shown', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    panel().querySelector<HTMLAnchorElement>('a[href="/manual/iam.forms"]')!.click();
    await settle(fixture);
    await search(fixture, 'roles');
    expect(panel().querySelector('[data-testid="manual-search-result"]')).not.toBeNull();

    button('manual-help-back').click();
    await settle(fixture);

    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().textContent).toContain('Users body');
    expect(
      panel().querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!.value,
    ).toBe('');
  });

  it('hides the results when an assistant citation opens another chapter', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    await search(fixture, 'roles');

    help.openHelp('iam.forms');
    await settle(fixture);

    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().textContent).toContain('Forms body');
  });

  it('scrolls the panel to the top when the history goes back to a location with no section', async () => {
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    const { fixture, help } = await setup();
    help.openHelp('iam.users');
    await settle(fixture);
    panel()
      .querySelector<HTMLAnchorElement>('a[href="/manual/iam.roles#iam.roles--list"]')!
      .click();
    await settle(fixture);
    scrollTo.mockClear();

    button('manual-help-back').click();
    await settle(fixture);

    expect(panel().textContent).toContain('Users body');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(scrollTo.mock.contexts.at(-1)).toBe(
      panel().querySelector('[data-testid="manual-help-scroll"]'),
    );
  });
});
