/**
 * Tests for the impersonation indicator in `SiteHeader` (design D8, `frontend-account-impersonation`
 * delta spec, "An indicator is visible for the whole impersonated session"). Focus:
 *   - the badge renders ONLY while `TokenStore.isImpersonating()` is true,
 *   - activating it calls `AuthenticationService.stopImpersonation()` (the rollback).
 */
import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AuthenticationService,
  BreadcrumbService,
  LangService,
  ThemePaletteService,
  TokenStore,
} from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { SiteHeader } from './site-header';

beforeEach(() => {
  // The constructor calls applyTheme('system') by default, which reads window.matchMedia —
  // not implemented in this project's vitest/jsdom environment. Stub a neutral response.
  vi.stubGlobal(
    'matchMedia',
    vi
      .fn()
      .mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function configureTestBed(
  isImpersonating: boolean,
  stopImpersonation = vi.fn().mockReturnValue(of(true)),
) {
  TestBed.configureTestingModule({
    imports: [
      SiteHeader,
      TranslocoTestingModule.forRoot({
        langs: {
          en: {
            navigation: { Impersonation: { Tooltip: 'End impersonation', EndedNotice: 'Ended' } },
          },
        },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      { provide: BreadcrumbService, useValue: { items: signal([]) } },
      { provide: LangService, useValue: { panel: signal([]) } },
      {
        provide: ThemePaletteService,
        useValue: { palettes: [], palette: signal('default'), set: vi.fn() },
      },
      { provide: TokenStore, useValue: { isImpersonating: signal(isImpersonating) } },
      { provide: AuthenticationService, useValue: { stopImpersonation } },
    ],
  });

  const fixture = TestBed.createComponent(SiteHeader);
  fixture.detectChanges();
  return fixture;
}

describe('SiteHeader — impersonation indicator', () => {
  it('renders the indicator while the session is impersonated', () => {
    const fixture = configureTestBed(true);
    const rendered = fixture.nativeElement.querySelector('ng-icon[name="lucideVenetianMask"]');
    expect(rendered).toBeTruthy();
  });

  it('does NOT render the indicator in a normal (non-impersonated) session', () => {
    const fixture = configureTestBed(false);
    const rendered = fixture.nativeElement.querySelector('ng-icon[name="lucideVenetianMask"]');
    expect(rendered).toBeFalsy();
  });

  it('calls stopImpersonation() when the indicator is activated (the rollback)', () => {
    const stopImpersonation = vi.fn().mockReturnValue(of(true));
    const fixture = configureTestBed(true, stopImpersonation);

    const icon = fixture.nativeElement.querySelector('ng-icon[name="lucideVenetianMask"]');
    const button = icon.closest('button');
    button.click();

    expect(stopImpersonation).toHaveBeenCalledOnce();
  });
});
