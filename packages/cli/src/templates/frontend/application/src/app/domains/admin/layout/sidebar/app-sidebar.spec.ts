/**
 * Tests for `AppSidebar`'s consumption of `LandingResolverService.sidebarIntent` — the discriminated
 * union `{ kind: 'collapse' } | { kind: 'restore'; open: boolean } | null` that lets the framework
 * (`@aurora`) stay free of any Spartan UI library import while still driving the sidebar: `AppSidebar`
 * (the sidebar's own root component, already living in the lazy-loaded admin layout) is the consumer.
 *
 * - `collapse`: snapshot the CURRENT `HlmSidebarService.open()` value, hand it back via
 *   `acknowledgeSidebarIntent({ previousOpen })`, THEN force `setOpen(false)` — order matters so the
 *   resolver records the state from BEFORE this component forces it closed.
 * - `restore`: apply `setOpen(intent.open)` FIRST, then acknowledge (no snapshot to report back).
 * - `null`: touch nothing.
 *
 * These tests instantiate `AppSidebar` via `TestBed.inject` (constructor + field initializers only,
 * no template render / no child components) — the same technique `login-form.spec.ts` uses for a
 * component with a heavy template, so none of `AppSidebar`'s child components (`NavMain`/`NavUser`/
 * `NavSecondary`) or their own providers need to be satisfied. `TestBed.tick()` flushes the
 * constructor's `effect()` deterministically (Angular 22.1) — no `setTimeout`-based polling.
 */
import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService, HealthService, LandingResolverService } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { HlmSidebarImports, HlmSidebarService } from '@spartan-ng/helm/sidebar';
import { environment } from 'environments/environment';
import { of } from 'rxjs';
import { AppSidebar } from './app-sidebar';
import { NavMain } from './nav-main';
import { NavSecondary } from './nav-secondary';
import { NavUser } from './nav-user';

function configureTestBed(
  sidebarIntent: { kind: 'collapse' } | { kind: 'restore'; open: boolean } | null,
  sidebarOpen: boolean,
) {
  const setOpen = vi.fn();
  const acknowledgeSidebarIntent = vi.fn();

  TestBed.configureTestingModule({
    providers: [
      AppSidebar,
      {
        provide: TranslocoService,
        useValue: { translate: (key: string) => key, selectTranslation: () => of({}) },
      },
      { provide: HealthService, useValue: { version: signal(null) } },
      {
        provide: CurrentAccountService,
        useValue: {
          displayName: signal(''),
          email: signal(''),
          permissions: signal([]),
          permissionsLoaded: signal(true),
        },
      },
      {
        provide: LandingResolverService,
        useValue: {
          sidebarIntent: signal(sidebarIntent),
          acknowledgeSidebarIntent,
        },
      },
      { provide: HlmSidebarService, useValue: { open: signal(sidebarOpen), setOpen } },
    ],
  });

  return { setOpen, acknowledgeSidebarIntent };
}

function flush(): void {
  TestBed.tick();
}

describe('AppSidebar — consumes the landing resolver sidebar intent', () => {
  it('on {kind:"collapse"}: snapshots the CURRENT open state, acknowledges it, THEN forces the sidebar closed', () => {
    const { setOpen, acknowledgeSidebarIntent } = configureTestBed({ kind: 'collapse' }, true);
    const callOrder: string[] = [];
    acknowledgeSidebarIntent.mockImplementation(() => callOrder.push('ack'));
    setOpen.mockImplementation(() => callOrder.push('setOpen'));

    TestBed.inject(AppSidebar);
    flush();

    expect(acknowledgeSidebarIntent).toHaveBeenCalledOnce();
    expect(acknowledgeSidebarIntent).toHaveBeenCalledWith({ previousOpen: true });
    expect(setOpen).toHaveBeenCalledOnce();
    expect(setOpen).toHaveBeenCalledWith(false);
    // Order matters: the resolver must learn the PRE-force state, not the post-force one.
    expect(callOrder).toEqual(['ack', 'setOpen']);
  });

  it('on {kind:"restore", open}: applies setOpen(open) FIRST, then acknowledges with no snapshot', () => {
    const { setOpen, acknowledgeSidebarIntent } = configureTestBed(
      { kind: 'restore', open: true },
      false,
    );
    const callOrder: string[] = [];
    setOpen.mockImplementation(() => callOrder.push('setOpen'));
    acknowledgeSidebarIntent.mockImplementation(() => callOrder.push('ack'));

    TestBed.inject(AppSidebar);
    flush();

    expect(setOpen).toHaveBeenCalledOnce();
    expect(setOpen).toHaveBeenCalledWith(true);
    expect(acknowledgeSidebarIntent).toHaveBeenCalledOnce();
    expect(acknowledgeSidebarIntent).toHaveBeenCalledWith();
    expect(callOrder).toEqual(['setOpen', 'ack']);
  });

  it('on null: touches neither the sidebar nor the resolver', () => {
    const { setOpen, acknowledgeSidebarIntent } = configureTestBed(null, true);

    TestBed.inject(AppSidebar);
    flush();

    // Non-tautological: if the effect ran unconditionally, both would have been called.
    expect(setOpen).not.toHaveBeenCalled();
    expect(acknowledgeSidebarIntent).not.toHaveBeenCalled();
  });
});

describe('AppSidebar — the user shown in the footer', () => {
  it('carries the real name and email and nothing else (no hardcoded avatar file)', () => {
    configureTestBed(null, true);
    TestBed.overrideProvider(CurrentAccountService, {
      useValue: {
        displayName: signal('Ana López'),
        email: signal('ana@example.com'),
        permissions: signal([]),
        permissionsLoaded: signal(true),
      },
    });

    const sidebar = TestBed.inject(AppSidebar);

    // Non-tautological: the pre-change computed also returned `avatar: '/assets/avatar.png'`.
    expect(sidebar.user()).toEqual({ name: 'Ana López', email: 'ana@example.com' });
  });
});

describe('AppSidebar — brand header', () => {
  const appearance = environment.appearance!;
  const originalBrand = appearance.brand;

  afterEach(() => {
    appearance.brand = originalBrand;
  });

  function render(brand: typeof originalBrand): HTMLElement {
    appearance.brand = brand;
    configureTestBed(null, true);
    TestBed.configureTestingModule({
      errorOnUnknownElements: false,
      errorOnUnknownProperties: false,
    });
    TestBed.overrideComponent(AppSidebar, {
      // Spartan sidebar primitives and children are out of scope: only the brand markup is under test.
      remove: { imports: [HlmSidebarImports, NavMain, NavUser, NavSecondary] },
    });
    const fixture = TestBed.createComponent(AppSidebar);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the logo image and the brand texts when a logo is declared', () => {
    const el = render({ name: 'Acme', subtitle: 'Portal', logo: 'assets/brand/logo.svg' });
    const header = el.querySelector('hlm-sidebar-header');
    const img = header?.querySelector('img');
    expect(img?.getAttribute('src')).toBe('assets/brand/logo.svg');
    expect(img?.getAttribute('alt')).toBe('');
    expect(header?.querySelector('ng-icon')).toBeNull();
    expect(header?.textContent).toContain('Acme');
    expect(header?.textContent).toContain('Portal');
  });

  it('keeps the icon box and omits the subtitle when neither logo nor subtitle is declared', () => {
    const el = render({ name: 'Acme' });
    const header = el.querySelector('hlm-sidebar-header');
    expect(header?.querySelector('img')).toBeNull();
    expect(header?.querySelector('ng-icon')).not.toBeNull();
    expect(header?.querySelectorAll('a > div:last-child span')).toHaveLength(1);
  });
});
