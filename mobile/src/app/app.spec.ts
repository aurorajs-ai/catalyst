import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Config } from '@ionic/angular';
import { App } from './app';
import { appConfig } from './app.config';

describe('App shell', () => {
  beforeEach(() => sessionStorage.clear());

  async function renderAt(url: string): Promise<{ element: HTMLElement; router: Router }> {
    TestBed.configureTestingModule({ providers: appConfig.providers });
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

  it('renders the placeholder page at the root route for a user with a session', async () => {
    sessionStorage.setItem('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));

    const { element } = await renderAt('/');

    expect(element.querySelector('app-home')).not.toBeNull();
  });

  it('keeps Ionic in md mode, so both platforms share one shape, with the iOS back gesture on', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const config = TestBed.inject(Config);

    expect(config.get('mode')).toBe('md');
    expect(config.getBoolean('swipeBackEnabled')).toBe(true);
  });
});
