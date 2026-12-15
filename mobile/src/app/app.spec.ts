import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PermissionSource } from '@aurora/modules/account';
import { Config } from '@ionic/angular';
import { ScriptedPermissionSource } from '../@aurora/modules/account/testing/scripted-permission-source';
import { App } from './app';
import { appConfig } from './app.config';
import { ItemResolutionApi } from './processes/operator/item-resolution/data-access/item-resolution.api';
import { InMemoryItemResolutionApi } from './processes/operator/item-resolution/data-access/testing/in-memory-item-resolution.api';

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
  ): Promise<{ element: HTMLElement; router: Router }> {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: PermissionSource, useValue: new ScriptedPermissionSource([permissions]) },
        { provide: ItemResolutionApi, useValue: new InMemoryItemResolutionApi() },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    return { element: fixture.nativeElement as HTMLElement, router };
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
    const source = new ScriptedPermissionSource([PROCESS_PERMISSIONS]);
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: PermissionSource, useValue: source }],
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
});
