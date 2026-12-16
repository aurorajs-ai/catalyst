import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AccountSource } from '@aurora/modules/account';
import { AuthenticationService, SessionStore } from '@aurora/modules/authentication';
import { unsavedChangesGuard } from '@aurora/modules/unsaved-changes';
import { Config } from '@ionic/angular';
import { ScriptedAccountSource } from '../@aurora/modules/account/testing/scripted-account-source';
import { AuthBrowser } from '../@aurora/modules/authentication/ports/auth-browser';
import { App } from './app';
import { appConfig } from './app.config';
import { ItemResolutionApi } from './processes/operator/item-resolution/data-access/item-resolution.api';
import { InMemoryItemResolutionApi } from './processes/operator/item-resolution/data-access/testing/in-memory-item-resolution.api';
import { itemResolutionRoutes } from './processes/operator/item-resolution/item-resolution.routes';

const PROCESS_PERMISSIONS = [
  'fixture.statefulItem.get',
  'fixture.statefulItem.update',
  'automation.stateMachineState.get',
];

describe('App shell', () => {
  beforeEach(() => sessionStorage.clear());

  async function renderAt(
    url: string,
    permissions: readonly string[] = PROCESS_PERMISSIONS,
    api = new InMemoryItemResolutionApi(),
  ): Promise<{ element: HTMLElement; router: Router; fixture: ComponentFixture<App> }> {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: AccountSource, useValue: new ScriptedAccountSource([permissions]) },
        { provide: ItemResolutionApi, useValue: api },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    return { element: fixture.nativeElement as HTMLElement, router, fixture };
  }

  it('hosts the pages in an ion-router-outlet inside ion-app', async () => {
    const { element } = await renderAt('/auth/sign-in');

    expect(element.querySelector('ion-app ion-router-outlet')).not.toBeNull();
  });

  it('sends a visitor without a session to the sign-in entry point', async () => {
    const { element, router } = await renderAt('/');

    expect(router.url).toBe('/auth/sign-in');
    expect(element.querySelector('app-sign-in')).not.toBeNull();
  });

  it('opens the only process the account may use, straight from the root', async () => {
    sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));

    const { element, router } = await renderAt('/');

    expect(router.url).toBe('/operator/item-resolution');
    expect(element.querySelector('app-item-list-page')).not.toBeNull();
  });

  it('explains that there is nothing to do for an account with no process', async () => {
    sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));

    const { element, router } = await renderAt('/', []);

    expect(router.url).toBe('/');
    expect(element.querySelector('[data-testid="no-process"]')).not.toBeNull();
  });

  it('does not show a process on a direct link when the account lacks its permissions', async () => {
    sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));

    const { element, router } = await renderAt('/operator/item-resolution', [
      'fixture.statefulItem.get',
    ]);

    expect(router.url).toBe('/');
    expect(element.querySelector('app-item-list-page')).toBeNull();
    expect(element.querySelector('[data-testid="no-process"]')).not.toBeNull();
  });

  it('asks nothing of the server for a direct link without a session', async () => {
    const source = new ScriptedAccountSource([PROCESS_PERMISSIONS]);
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: AccountSource, useValue: source }],
    });
    TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/operator/item-resolution');

    expect(TestBed.inject(Router).url).toBe('/auth/sign-in');
    expect(source.calls).toBe(0);
  });

  it('keeps Ionic in md mode, so both platforms share one shape, with the iOS back gesture on', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const config = TestBed.inject(Config);

    expect(config.get('mode')).toBe('md');
    expect(config.getBoolean('swipeBackEnabled')).toBe(true);
  });

  describe('the back button of the resolve form', () => {
    const RECORD = '/operator/item-resolution/a';
    const api = () => new InMemoryItemResolutionApi([{ id: 'a', code: 'ITEM-A' }]);

    async function pressBack(fixture: ComponentFixture<App>, element: HTMLElement): Promise<void> {
      const back = element.querySelector('app-item-resolve-page ion-back-button') as HTMLElement;
      (back.shadowRoot?.querySelector('button') ?? back).click();
      for (let turn = 0; turn < 5; turn++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        fixture.detectChanges();
      }
    }

    it('goes to the record of the form after a reload or a direct link, where there is no stack', async () => {
      sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
      const { element, router, fixture } = await renderAt(
        `${RECORD}/resolve`,
        PROCESS_PERMISSIONS,
        api(),
      );

      await pressBack(fixture, element);

      expect(router.url).toBe(RECORD);
    });

    it('goes back to the page that opened it when there is a stack', async () => {
      sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
      const { element, router, fixture } = await renderAt(RECORD, PROCESS_PERMISSIONS, api());
      await router.navigateByUrl(`${RECORD}/resolve`);
      fixture.detectChanges();
      await fixture.whenStable();

      await pressBack(fixture, element);

      expect(router.url).toBe(RECORD);
    });
  });

  describe('a device shared by two people', () => {
    const LIST = '/operator/item-resolution';
    const settle = async (fixture: ComponentFixture<App>): Promise<void> => {
      for (let turn = 0; turn < 5; turn++) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        fixture.detectChanges();
      }
    };

    /** The server refuses the refresh token: the session ends by itself, as a rejected renewal does. */
    const endSessionByRejectedRenewal = async (): Promise<void> => {
      vi.stubGlobal(
        'fetch',
        vi.fn(
          async () =>
            new Response(JSON.stringify({ error: 'invalid_grant' }), {
              status: 400,
              headers: { 'content-type': 'application/json' },
            }),
        ),
      );
      expect(await TestBed.inject(AuthenticationService).renew()).toBe('rejected');
    };

    /** The user taps Sign out; the browser logout comes back at once. */
    const endSessionBySignOut = async (): Promise<void> => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('{}', { status: 200 })),
      );
      await TestBed.inject(AuthenticationService).signOut();
    };
    afterEach(() => vi.unstubAllGlobals());

    it.each([
      ['a rejected renewal', endSessionByRejectedRenewal],
      ['a sign-out', endSessionBySignOut],
    ])('keeps no page of a session ended by %s alive for the next one', async (_name, end) => {
      sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
      const api = new InMemoryItemResolutionApi([{ id: 'a', code: 'PRIVATE-OF-FIRST' }]);
      TestBed.overrideProvider(AuthBrowser, {
        useValue: {
          open: async (request: { returnAddress: string }) => ({
            kind: 'callback',
            url: request.returnAddress,
          }),
        },
      });
      const { element, router, fixture } = await renderAt(LIST, PROCESS_PERMISSIONS, api);
      await router.navigateByUrl(`${LIST}/a`);
      await settle(fixture);
      expect(element.textContent).toContain('PRIVATE-OF-FIRST');

      await end();
      await settle(fixture);
      expect(router.url).toBe('/auth/sign-in');

      // Another person signs in, and the read of the list fails
      api.readFailure = new Error('offline');
      await TestBed.inject(SessionStore).save({ accessToken: 'b', refreshToken: 's' });
      await router.navigateByUrl('/', { replaceUrl: true });
      await settle(fixture);

      expect(element.textContent).not.toContain('PRIVATE-OF-FIRST');
      expect(element.querySelector('app-item-detail-page')).toBeNull();
      expect(element.querySelectorAll('app-item-list-page')).toHaveLength(1);
    });
  });

  it('guards the resolve route against losing what the user typed', () => {
    const resolve = itemResolutionRoutes.find((route) => route.path === ':id/resolve');

    expect(resolve?.canDeactivate).toContain(unsavedChangesGuard);
  });
});
