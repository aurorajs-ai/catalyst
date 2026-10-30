import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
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

const INDEX = [
  {
    id: 'iam.users',
    title: 'Users',
    route: '/iam/users',
    tour: {
      id: 'iam.users',
      steps: [{ target: 'iam.users.table', title: 'Table', text: 'The table' }],
    },
  },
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
  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query: vi.fn(() => indexResponse) } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('a1'),
          metaList: () => signal<readonly unknown[]>(options.seen ?? []),
          addMetaItems: vi.fn(),
        },
      },
      { provide: TOUR_DRIVER_FACTORY, useValue: () => ({ drive, destroy: vi.fn() }) },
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
  return { fixture, indexResponse, drive };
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
    const { fixture, indexResponse, drive } = await firstVisit({ seen: ['iam.users'] });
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
