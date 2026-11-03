import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ManualHelpPanel } from './manual-help-panel.component';
import type { Tour } from './manual-tour';
import { TourRunnerService } from './manual-tour-runner.service';
import { ManualService } from './manual.service';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const USERS_TOUR: Tour = {
  id: 'iam.users',
  title: 'Users',
  screen: null,
  steps: [{ target: 'iam.users.table', title: 'Table', text: 'The table' }],
};

@Component({
  imports: [ManualHelpPanel, RouterOutlet],
  template: `
    <au-manual-help-panel />
    <router-outlet />
  `,
})
class LayoutHost {}

// The target sits behind an `@if`, so it reaches the DOM only on the screen's first update pass,
// like the header or help action of a real screen (they depend on signals such as the index).
@Component({
  template: `
    @if (ready()) {
      <div data-tour="iam.users.table"></div>
    }
  `,
})
class UsersScreen {
  protected readonly ready = signal(true);
}

@Component({ template: '<p>roles</p>' })
class RolesScreen {}

async function setup() {
  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query: vi.fn(() => of({ data: undefined })) } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('a1'),
          metaList: () => signal([]),
          addMetaItems: vi.fn(),
        },
      },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
      provideRouter([
        { path: 'iam/users', component: UsersScreen },
        { path: 'iam/roles', component: RolesScreen },
      ]),
    ],
  });

  const tours = new Map<string, Tour[]>([['/iam/users', [USERS_TOUR]]]);
  vi.spyOn(TestBed.inject(ManualService), 'toursForRoute').mockImplementation(
    (route) => tours.get(route) ?? [],
  );
  const runner = TestBed.inject(TourRunnerService);
  const register = vi.spyOn(runner, 'register');
  const targetsPresentAtStart: boolean[] = [];
  const startIfUnseen = vi.spyOn(runner, 'startIfUnseen').mockImplementation(() => {
    targetsPresentAtStart.push(document.querySelector('[data-tour="iam.users.table"]') !== null);
    return true;
  });

  const router = TestBed.inject(Router);
  const fixture = TestBed.createComponent(LayoutHost);
  fixture.detectChanges();
  await fixture.whenStable();
  const go = async (url: string) => {
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
  };
  return { go, register, startIfUnseen, targetsPresentAtStart };
}

describe('ManualHelpPanel — tour of the current screen', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('registers the tour of the screen and starts it once the screen rendered its targets', async () => {
    const { go, register, startIfUnseen, targetsPresentAtStart } = await setup();

    await go('/iam/users');

    expect(register).toHaveBeenLastCalledWith([USERS_TOUR]);
    expect(startIfUnseen).toHaveBeenCalledTimes(1);
    expect(startIfUnseen).toHaveBeenCalledWith([USERS_TOUR]);
    // The driver needs the target in the DOM: starting before the render would find none.
    expect(targetsPresentAtStart).toEqual([true]);
  });

  it('matches the route ignoring query string and fragment', async () => {
    const { go, startIfUnseen } = await setup();

    await go('/iam/users?page=2#top');

    expect(startIfUnseen).toHaveBeenCalledWith([USERS_TOUR]);
  });

  it('clears the registered tour and starts nothing on a screen without a tour', async () => {
    const { go, register, startIfUnseen } = await setup();
    await go('/iam/users');
    startIfUnseen.mockClear();

    await go('/iam/roles');

    expect(register).toHaveBeenLastCalledWith([]);
    expect(startIfUnseen).not.toHaveBeenCalled();
  });
});
