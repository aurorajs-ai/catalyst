import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AccountSource } from '@aurora/modules/account';
import { Config } from '@ionic/angular';
import { ScriptedAccountSource } from '../@aurora/modules/account/testing/scripted-account-source';
import { PROCESSES } from '../@aurora/modules/processes/processes.tokens';
import { App } from './app';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { projectProcesses, projectProviders, projectRoutes } from './processes/project-processes';

// Tests that need a process live beside it (`processes/<profile>/<process>/*.shell.spec.ts`), so
// this file passes in a project that registers none.
describe('App shell', () => {
  beforeEach(() => sessionStorage.clear());

  async function renderAt(url: string, permissions: readonly string[] = []) {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: AccountSource, useValue: new ScriptedAccountSource([permissions]) },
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

  it('explains that there is nothing to do for an account with no process', async () => {
    sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));

    const { element, router } = await renderAt('/', []);

    expect(router.url).toBe('/');
    expect(element.querySelector('[data-testid="no-process"]')).not.toBeNull();
  });

  it('asks nothing of the server for a link without a session', async () => {
    const source = new ScriptedAccountSource([['any.permission']]);
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: AccountSource, useValue: source }],
    });
    TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');

    expect(TestBed.inject(Router).url).toBe('/auth/sign-in');
    expect(source.calls).toBe(0);
  });

  it('keeps Ionic in md mode, so both platforms share one shape, with the iOS back gesture on', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const config = TestBed.inject(Config);

    expect(config.get('mode')).toBe('md');
    expect(config.getBoolean('swipeBackEnabled')).toBe(true);
  });

  describe('the processes of the project', () => {
    it('are the only ones the shell lists', () => {
      const bound = appConfig.providers.find(
        (provider) => (provider as { provide?: unknown }).provide === PROCESSES,
      );

      expect((bound as { useValue: unknown }).useValue).toBe(projectProcesses);
    });

    it('mount their routes under the parent that holds the session guard', () => {
      const parent = routes.find((route) => route.path === '' && route.children);

      for (const route of projectRoutes) expect(parent?.children).toContain(route);
    });

    it('bring their own providers', () => {
      for (const provider of projectProviders) expect(appConfig.providers).toContain(provider);
    });
  });
});
