/**
 * Tests for the impersonation indicator in `SiteHeader` (design D8, `frontend-account-impersonation`
 * delta spec, "An indicator is visible for the whole impersonated session"). Focus:
 *   - the badge renders ONLY while `SessionStore.isImpersonating()` is true,
 *   - activating it calls `AuthenticationService.stopImpersonation()` (the rollback),
 *   - the header only claims success when the rollback really happened (finding C10).
 */
import '@angular/compiler';
import { ChangeDetectorRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import {
  AuthenticationService,
  BreadcrumbService,
  LangService,
  ManualHelpService,
  ManualService,
  SessionStore,
  ThemePaletteService,
} from '@aurora';
import { IMPERSONATION_ENDED_TOAST_ID } from '@aurora/modules/authentication';
import { CommandPaletteService } from '@aurora/modules/command-palette';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { BrnTooltip } from '@spartan-ng/brain/tooltip';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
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
  session: boolean | SessionStore,
  overrides: {
    manualIndex?: { id: string }[];
    stopImpersonation?: ReturnType<typeof vi.fn>;
    navigate?: ReturnType<typeof vi.fn>;
    url?: string;
    chapterForRoute?: (url: string) => string | null;
    lang?: string;
  } = {},
) {
  const stopImpersonation = overrides.stopImpersonation ?? vi.fn().mockReturnValue(of(true));
  const signOut = vi.fn().mockReturnValue(of(true));
  const navigate = overrides.navigate ?? vi.fn().mockResolvedValue(true);

  TestBed.configureTestingModule({
    imports: [
      SiteHeader,
      TranslocoTestingModule.forRoot({
        langs: {
          en: {
            'command-palette': { Trigger: 'Search…' },
            navigation: {
              Impersonation: {
                Tooltip: 'End impersonation',
                EndedNotice: 'Ended',
              },
            },
          },
          es: {
            navigation: {
              Language: 'Idioma',
              Fullscreen: 'Pantalla completa',
              ExitFullscreen: 'Salir de pantalla completa',
              Palette: 'Paleta',
              Theme: 'Tema',
              ThemeLight: 'Claro',
              ThemeDark: 'Oscuro',
              ThemeSystem: 'Sistema',
            },
          },
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
      }),
    ],
    providers: [
      { provide: BreadcrumbService, useValue: { items: signal([]) } },
      { provide: LangService, useValue: { panel: signal([]) } },
      {
        provide: ThemePaletteService,
        useValue: { palettes: [], palette: signal('default'), set: vi.fn() },
      },
      {
        provide: SessionStore,
        useValue: typeof session === 'boolean' ? { isImpersonating: signal(session) } : session,
      },
      { provide: AuthenticationService, useValue: { stopImpersonation, signOut } },
      { provide: Router, useValue: { navigate, url: overrides.url ?? '/' } },
      {
        provide: ManualService,
        useValue: {
          index: signal(overrides.manualIndex ?? []),
          chapterForRoute: overrides.chapterForRoute ?? (() => null),
        },
      },
    ],
  });

  if (overrides.lang) TestBed.inject(TranslocoService).setActiveLang(overrides.lang);
  const fixture = TestBed.createComponent(SiteHeader);
  fixture.detectChanges();
  return { fixture, stopImpersonation, signOut, navigate };
}

function clickIndicator(fixture: ReturnType<typeof configureTestBed>['fixture']): void {
  const icon = fixture.nativeElement.querySelector('ng-icon[name="lucideVenetianMask"]');
  (icon.closest('button') as HTMLButtonElement).click();
}

describe('SiteHeader — impersonation indicator', () => {
  let toastSuccess: ReturnType<typeof vi.spyOn>;
  let toastInfo: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    toastSuccess = vi.spyOn(toast, 'success').mockImplementation(() => undefined as never);
    toastInfo = vi.spyOn(toast, 'info').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    toastSuccess.mockRestore();
    toastInfo.mockRestore();
  });

  it('renders the indicator while the session is impersonated', () => {
    const { fixture } = configureTestBed(true);
    const rendered = fixture.nativeElement.querySelector('ng-icon[name="lucideVenetianMask"]');
    expect(rendered).toBeTruthy();
  });

  it('does NOT render the indicator in a normal (non-impersonated) session', () => {
    const { fixture } = configureTestBed(false);
    const rendered = fixture.nativeElement.querySelector('ng-icon[name="lucideVenetianMask"]');
    expect(rendered).toBeFalsy();
  });

  it('calls stopImpersonation() when the indicator is activated (the rollback)', () => {
    const { fixture, stopImpersonation } = configureTestBed(true);

    clickIndicator(fixture);

    expect(stopImpersonation).toHaveBeenCalledOnce();
  });

  it('announces success only when the rollback actually happened', () => {
    const { fixture, signOut } = configureTestBed(true);

    clickIndicator(fixture);

    // The stable id makes it replace the notice the coordinator may give for the same transition.
    expect(toastSuccess).toHaveBeenCalledExactlyOnceWith('Ended', {
      id: IMPERSONATION_ENDED_TOAST_ID,
    });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('claims nothing, and keeps the session, when the impersonation did not end (C10)', () => {
    const { fixture, signOut, navigate } = configureTestBed(true, {
      stopImpersonation: vi.fn().mockReturnValue(of(false)),
    });

    clickIndicator(fixture);

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastInfo).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('SiteHeader — indicator over the state of the backend', () => {
  const OPERATOR = {
    isAuthenticated: true,
    accountId: 'operator-1',
    actorAccountId: null,
    identityKey: 'key-operator',
    expiresAt: '2030-01-01T00:00:00.000Z',
  };
  const IMPERSONATED = {
    ...OPERATOR,
    accountId: 'target-1',
    actorAccountId: 'operator-1',
    identityKey: 'key-target',
  };

  const indicator = (element: HTMLElement) =>
    element.querySelector('ng-icon[name="lucideVenetianMask"]');

  function render(stop: (store: SessionStore) => boolean) {
    const store = new SessionStore();
    store.set(IMPERSONATED);
    const { fixture } = configureTestBed(store, {
      stopImpersonation: vi.fn(() => of(stop(store))),
    });
    return { fixture, store };
  }

  beforeEach(() => {
    vi.spyOn(toast, 'success').mockImplementation(() => undefined as never);
  });

  afterEach(() => vi.restoreAllMocks());

  it('goes away when the state has no actor any more', () => {
    const { fixture } = render((store) => {
      store.set({ ...OPERATOR, identityKey: 'key-operator-2' });
      return true;
    });
    expect(indicator(fixture.nativeElement)).not.toBeNull();

    clickIndicator(fixture);
    fixture.detectChanges();

    expect(indicator(fixture.nativeElement)).toBeNull();
  });

  it('stays while the backend did not confirm the end', () => {
    const { fixture } = render(() => false);

    clickIndicator(fixture);
    fixture.detectChanges();

    expect(indicator(fixture.nativeElement)).not.toBeNull();
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe('SiteHeader — selected language', () => {
  it('follows the active language when something else changes it', () => {
    const { fixture } = configureTestBed(false);
    expect(fixture.componentInstance.currentLang()).toBe('en');

    // E.g. the profile language applied by the account adapter, not the header's own setLang().
    TestBed.inject(TranslocoService).setActiveLang('es');

    // Non-tautological: a signal read once at construction would still report 'en'.
    expect(fixture.componentInstance.currentLang()).toBe('es');
  });

  it('setLang() switches the active language', () => {
    const { fixture } = configureTestBed(false);

    fixture.componentInstance.setLang('es');

    expect(TestBed.inject(TranslocoService).getActiveLang()).toBe('es');
    expect(fixture.componentInstance.currentLang()).toBe('es');
  });
});

describe('SiteHeader — global help action', () => {
  const helpButton = (fixture: ReturnType<typeof configureTestBed>['fixture']) =>
    fixture.nativeElement.querySelector(
      '[data-testid="site-header-help"]',
    ) as HTMLButtonElement | null;

  it('does not render the help button when the manual has no chapters', () => {
    const { fixture } = configureTestBed(false, { manualIndex: [] });

    expect(helpButton(fixture)).toBeNull();
  });

  it('renders the help button when the manual has chapters', () => {
    const { fixture } = configureTestBed(false, { manualIndex: [{ id: 'iam.users' }] });

    expect(helpButton(fixture)).not.toBeNull();
  });

  it('opens the chapter that the manual resolves from the current url', () => {
    const chapterForRoute = vi.fn((url: string) =>
      url === '/iam/users/edit/42' ? 'iam.users' : null,
    );
    const { fixture } = configureTestBed(false, {
      manualIndex: [{ id: 'iam.users' }],
      url: '/iam/users/edit/42',
      chapterForRoute,
    });
    const help = TestBed.inject(ManualHelpService);

    helpButton(fixture)!.click();

    expect(chapterForRoute).toHaveBeenCalledWith('/iam/users/edit/42');
    expect(help.isOpen()).toBe(true);
    expect(help.location()).toEqual({ chapterId: 'iam.users', sectionId: null });
  });

  it('opens the panel with no chapter, for searching, when no chapter documents the screen', () => {
    const { fixture } = configureTestBed(false, {
      manualIndex: [{ id: 'iam.users' }],
      url: '/hr/payroll',
    });
    const help = TestBed.inject(ManualHelpService);
    expect(help.isOpen()).toBe(false);

    helpButton(fixture)!.click();

    expect(help.isOpen()).toBe(true);
    expect(help.chapterId()).toBeNull();
  });

  it('carries the help tour role so the general tours can point at it', () => {
    const { fixture } = configureTestBed(false, { manualIndex: [{ id: 'iam.users' }] });

    expect(helpButton(fixture)!.getAttribute('data-tour')).toBe('layout.help');
  });
});

describe('SiteHeader — command palette trigger', () => {
  const trigger = (fixture: ReturnType<typeof configureTestBed>['fixture']) =>
    fixture.nativeElement.querySelector(
      '[data-testid="command-palette-trigger"]',
    ) as HTMLButtonElement | null;

  afterEach(() => vi.unstubAllGlobals());

  it('is rendered immediately before the help action', () => {
    const { fixture } = configureTestBed(false, { manualIndex: [{ id: 'iam.users' }] });
    const help = fixture.nativeElement.querySelector('[data-testid="site-header-help"]');

    expect(trigger(fixture)).not.toBeNull();
    expect(trigger(fixture)!.closest('au-command-palette-trigger')!.nextElementSibling).toBe(help);
  });

  it('shows the shortcut of macOS', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    const { fixture } = configureTestBed(false);

    expect(trigger(fixture)!.querySelector('kbd')!.textContent!.trim()).toBe('⌘ K');
    expect(trigger(fixture)!.textContent).toContain('Search…');
  });

  it('shows Ctrl K on other systems', () => {
    vi.stubGlobal('navigator', { platform: 'Win32' });
    const { fixture } = configureTestBed(false);

    expect(trigger(fixture)!.querySelector('kbd')!.textContent!.trim()).toBe('Ctrl K');
  });

  it('opens the palette', () => {
    const { fixture } = configureTestBed(false);
    const palette = TestBed.inject(CommandPaletteService);
    expect(palette.isOpen()).toBe(false);

    trigger(fixture)!.click();

    expect(palette.isOpen()).toBe(true);
  });
});

describe('SiteHeader — translated controls', () => {
  // Without impersonation and without manual chapters the tooltips are, in template order:
  // language, fullscreen, palette (only when the environment offers it), theme (always last).
  const CONTROLS = { language: 0, fullscreen: 1, palette: 2, theme: -1 } as const;

  const control = (
    fixture: ReturnType<typeof configureTestBed>['fixture'],
    name: keyof typeof CONTROLS,
  ) => fixture.debugElement.queryAll(By.directive(HlmTooltip)).at(CONTROLS[name])!;
  const tooltipOf = (
    fixture: ReturnType<typeof configureTestBed>['fixture'],
    name: keyof typeof CONTROLS,
  ) => control(fixture, name).injector.get(BrnTooltip).brnTooltip();

  it('names the language control in the language of the user', () => {
    const { fixture } = configureTestBed(false, { lang: 'es' });

    expect(tooltipOf(fixture, 'language')).toBe('Idioma');
  });

  it('names the fullscreen control, and its exit action while in fullscreen', () => {
    const { fixture } = configureTestBed(false, { lang: 'es' });

    expect(tooltipOf(fixture, 'fullscreen')).toBe('Pantalla completa');

    fixture.componentInstance.isFullscreen.set(true);
    fixture.detectChanges();

    expect(tooltipOf(fixture, 'fullscreen')).toBe('Salir de pantalla completa');
  });

  it('names the palette and theme controls', () => {
    const { fixture } = configureTestBed(false, { lang: 'es' });
    // The test build uses the production environment, which hides the palette selector.
    Object.assign(fixture.componentInstance, { showPaletteSelector: true });
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();

    expect(tooltipOf(fixture, 'palette')).toBe('Paleta');
    expect(tooltipOf(fixture, 'theme')).toBe('Tema');
  });

  it('lists the options of the theme menu translated', () => {
    const { fixture } = configureTestBed(false, { lang: 'es' });

    control(fixture, 'theme').nativeElement.click();
    fixture.detectChanges();

    const options = [...document.body.querySelectorAll('[role="menuitemcheckbox"]')].map((option) =>
      option.textContent!.trim(),
    );
    expect(options).toEqual(['Claro', 'Oscuro', 'Sistema']);
  });
});
