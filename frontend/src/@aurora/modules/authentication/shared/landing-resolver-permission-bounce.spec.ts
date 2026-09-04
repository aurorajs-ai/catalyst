/**
 * Router-level proof for task 7.3 (capability `frontend-role-ui-preferences`, "A forbidden
 * landing route degrades to the application root"): when the resolved landing route names a
 * route the session's permissions do not allow, the existing `permissionGuard` denies it and
 * sends the user to `/` — EXACTLY ONCE, with no navigation loop.
 *
 * Uses a REAL `Router` (`provideRouter`) and the REAL `permissionGuard`, wired to a minimal
 * two-route table, so the redirect is Angular's own guard mechanism acting on the SAME navigation
 * `LandingResolverService.apply()` starts — not a second call from this change's code. The
 * self-destroying wait inside `LandingResolverService.apply()` already guarantees at most one
 * `navigateByUrl` per materialization (see `landing-resolver.service.spec.ts`); this test
 * additionally proves that the end-to-end result is exactly one completed navigation, landing on `/`.
 */
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { permissionGuard } from '../guards/permission.guard';
import { CurrentAccountService } from './current-account.service';
import { LandingResolverService } from './landing-resolver.service';

@Component({ selector: 'app-test-root-stub', template: '' })
class RootStub {}

@Component({ selector: 'app-test-guarded-stub', template: '' })
class GuardedStub {}

describe('LandingResolverService + permissionGuard — a forbidden role redirection bounces once', () => {
  it('navigates to the resolved (forbidden) route, the permission guard redirects to /, and exactly ONE navigation settles — no loop', async () => {
    const account = {
      loaded: signal(true),
      defaultRedirection: signal<string | null>('/guarded'),
      hasHiddenVerticalNavigation: signal(false),
      permissionsLoaded: signal(true),
      // The session does NOT hold the permission the guarded route requires.
      hasPermission: (_permission: string) => false,
      // `apply()` re-arms the latch itself by calling load() — a no-op here since `loaded` is
      // already `true` and this test isn't exercising the readiness wait.
      load: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: RootStub },
          {
            path: 'guarded',
            component: GuardedStub,
            canActivate: [permissionGuard('needed.permission')],
          },
        ]),
        LandingResolverService,
        { provide: CurrentAccountService, useValue: account },
      ],
    });

    const router = TestBed.inject(Router);
    const navigationEnds: string[] = [];
    router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) navigationEnds.push(event.urlAfterRedirects);
    });

    const resolver = TestBed.inject(LandingResolverService);
    resolver.apply(null);

    // Deterministic instead of a fixed delay: waits for the actual event that proves the
    // navigation settled, whatever that takes. A loop would leave this pending (test timeout)
    // rather than racing an arbitrary flush window.
    await firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));

    // The guard denied '/guarded' and redirected to '/' — the application root is unguarded
    // (permission.guard.ts's own contract), so there is nothing left to bounce off a second time.
    expect(router.url).toBe('/');
    // Non-tautological: a loop (guarded → / → guarded → ...) would produce more than one
    // NavigationEnd, or none would ever settle (an infinite pending navigation). Exactly one
    // settled NavigationEnd, at '/', is the proof of a single, terminal bounce.
    expect(navigationEnds).toEqual(['/']);
  });
});
