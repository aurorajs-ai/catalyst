import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { type Config } from 'driver.js';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { ManualHelpPanel } from './manual-help-panel.component';
import { TOUR_DRIVER_FACTORY } from './manual-tour-runner.service';
import { ManualService } from './manual.service';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const OWN_TOUR = {
  id: 'iam.users',
  title: 'Users',
  screen: null,
  steps: [{ target: 'iam.users.table', title: 'Users table', text: 'The table' }],
};

const GENERAL_LIST_TOUR = {
  id: 'general.list',
  title: 'Lists',
  screen: 'list',
  steps: [{ target: 'table', title: 'List table', text: 'Any list table' }],
};

const GENERAL_FORM_TOUR = {
  id: 'general.form',
  title: 'Forms',
  screen: 'form',
  steps: [{ target: 'save', title: 'Form save', text: 'Any save button' }],
};

const INDEX = [
  { id: 'general.lists', title: 'Lists', route: null, tour: GENERAL_LIST_TOUR },
  { id: 'general.forms', title: 'Forms', route: null, tour: GENERAL_FORM_TOUR },
  { id: 'iam.users', title: 'Users', route: '/iam/users', tour: OWN_TOUR },
];

@Component({
  imports: [ManualHelpPanel, RouterOutlet],
  template: `
    <au-manual-help-panel />
    <router-outlet />
  `,
})
class LayoutHost {}

/**
 * A real screen wraps its template in `*transloco`, which renders only once the translation scope
 * file has loaded: the targets reach the DOM after the screen was created, on no schedule of the
 * manual. `contentLoaded` stands for that load.
 */
const contentLoaded = signal(true);

@Component({
  template: `
    @if (contentLoaded()) {
      <div data-tour="iam.users.table"></div>
    }
  `,
})
class UsersScreen {
  protected readonly contentLoaded = contentLoaded;
}

/**
 * The first visit of a user after a full reload, with the REAL chain: the manual index (and so the
 * tour) arrives from the server after the screen already rendered, with nothing else asking for a
 * render. Only the driver is a fake.
 */
async function firstVisit(options: { seen?: string[] } = {}) {
  contentLoaded.set(true);
  const indexResponse = new Subject<unknown>();
  const drive = vi.fn();
  const configs: Config[] = [];
  const addMetaItems = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query: vi.fn(() => indexResponse) } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('a1'),
          metaList: () => signal<readonly unknown[]>(options.seen ?? []),
          addMetaItems,
        },
      },
      {
        provide: TOUR_DRIVER_FACTORY,
        useValue: (config: Config) => {
          configs.push(config);
          return { drive, destroy: vi.fn() };
        },
      },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
      provideRouter([{ path: 'iam/users', component: UsersScreen }]),
    ],
  });

  const router = TestBed.inject(Router);
  const fixture = TestBed.createComponent(LayoutHost);
  await router.navigateByUrl('/iam/users');
  fixture.detectChanges();
  await fixture.whenStable();

  TestBed.inject(ManualService).start();
  TestBed.tick();
  return { fixture, indexResponse, drive, configs, addMetaItems };
}

describe('ManualHelpPanel — tour on the first visit', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('starts the tour when the index arrives after the screen rendered', async () => {
    const { fixture, indexResponse, drive } = await firstVisit();
    expect(drive).not.toHaveBeenCalled();

    indexResponse.next({ data: { manualIndex: INDEX } });
    await fixture.whenStable();

    expect(drive).toHaveBeenCalledTimes(1);
  });

  it('runs the general list tour and the own tour as one walk-through, general steps first', async () => {
    const { fixture, indexResponse, drive, configs, addMetaItems } = await firstVisit();

    indexResponse.next({ data: { manualIndex: INDEX } });
    await fixture.whenStable();

    expect(drive).toHaveBeenCalledTimes(1);
    expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual([
      'List table',
      'Users table',
    ]);
    configs[0].onDestroyed?.(undefined, {} as never, {} as never);
    expect(addMetaItems).toHaveBeenCalledWith('tours', ['general.list', 'iam.users']);
  });

  it('runs only the own steps on a screen after the general list tour was seen', async () => {
    const { fixture, indexResponse, configs } = await firstVisit({ seen: ['general.list'] });

    indexResponse.next({ data: { manualIndex: INDEX } });
    await fixture.whenStable();

    expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual(['Users table']);
  });

  it('starts the tour once the screen content arrives after the index', async () => {
    const { fixture, indexResponse, drive } = await firstVisit();
    contentLoaded.set(false);
    fixture.detectChanges();
    await fixture.whenStable();

    indexResponse.next({ data: { manualIndex: INDEX } });
    await fixture.whenStable();
    expect(drive).not.toHaveBeenCalled();

    contentLoaded.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(drive).toHaveBeenCalledTimes(1);
  });

  it('does not start a tour the user already saw, even when its targets appear later', async () => {
    const { fixture, indexResponse, drive } = await firstVisit({
      seen: ['iam.users', 'general.list'],
    });
    contentLoaded.set(false);
    fixture.detectChanges();
    await fixture.whenStable();

    indexResponse.next({ data: { manualIndex: INDEX } });
    contentLoaded.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(drive).not.toHaveBeenCalled();
  });
});
