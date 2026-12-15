import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';

describe('App shell', () => {
  async function renderAt(url: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('hosts the pages in an ion-router-outlet inside ion-app', async () => {
    const element = await renderAt('/');

    expect(element.querySelector('ion-app ion-router-outlet')).not.toBeNull();
  });

  it('renders the placeholder page at the root route', async () => {
    const element = await renderAt('/');

    expect(element.querySelector('app-home')).not.toBeNull();
  });
});
