/**
 * Tests for `LandingResolverService` — the single entry point invoked at the three session
 * materialization points (capability `frontend-role-ui-preferences`, "Navigation waits until the
 * account load settles" + "The sidebar starts collapsed when a role hides the vertical
 * navigation"). Focus:
 *   - `apply()` OWNS the re-arm: it calls `currentAccount.load()` itself, FIRST, before waiting —
 *     a stale `true` readiness left over from a PREVIOUS session cannot short-circuit the wait.
 *   - A load that settles in FAILURE still navigates (never strands the user); a load that never
 *     settles at all still navigates once `LANDING_WAIT_TIMEOUT_MS` elapses.
 *   - The sidebar intent (`sidebarIntent`, a discriminated union) is raised exactly once when the
 *     session hides the vertical navigation, reset at the top of every `apply()` so an unconsumed
 *     intent cannot leak into an unrelated later materialization, and a FORCED collapse is undone
 *     (`{ kind: 'restore' }`) by the next materialization that does not ask for one.
 *
 * Uses `TestBed.tick()` (Angular 22.1, deterministic) to flush the resolver's `effect()`-based wait
 * — no `setTimeout`-based polling.
 */
import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CurrentAccountService } from './current-account.service';
import { LANDING_WAIT_TIMEOUT_MS, LandingResolverService } from './landing-resolver.service';

function configureTestBed(initial: {
  loaded: boolean;
  defaultRedirection: string | null;
  hasHiddenVerticalNavigation: boolean;
}) {
  const loadedSig = signal(initial.loaded);
  const defaultRedirectionSig = signal(initial.defaultRedirection);
  const hasHiddenVerticalNavigationSig = signal(initial.hasHiddenVerticalNavigation);
  const navigateByUrl = vi.fn();
  // The REAL adapter's load() re-arms `loaded` to false synchronously on entry (port contract,
  // frontend-current-user-display spec). The resolver now calls load() itself, so the mock must
  // honor that contract for the reactive wait to mean anything.
  const load = vi.fn(() => loadedSig.set(false));

  const fakeAccount = {
    loaded: loadedSig,
    defaultRedirection: defaultRedirectionSig,
    hasHiddenVerticalNavigation: hasHiddenVerticalNavigationSig,
    load,
  };

  TestBed.configureTestingModule({
    providers: [
      LandingResolverService,
      { provide: CurrentAccountService, useValue: fakeAccount },
      { provide: Router, useValue: { navigateByUrl } },
    ],
  });

  return {
    loadedSig,
    defaultRedirectionSig,
    hasHiddenVerticalNavigationSig,
    navigateByUrl,
    load,
  };
}

function flush(): void {
  TestBed.tick();
}

describe('LandingResolverService — apply() owns the re-arm', () => {
  it('calls currentAccount.load() exactly once, synchronously, before waiting', () => {
    const { load } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);

    expect(load).toHaveBeenCalledOnce();
  });

  it('does not navigate while loaded() is false', () => {
    const { navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    flush();

    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('navigates once loaded() settles, to the resolved route', () => {
    const { loadedSig, navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: '/production',
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    flush();
    expect(navigateByUrl).not.toHaveBeenCalled();

    loadedSig.set(true);
    flush();

    expect(navigateByUrl).toHaveBeenCalledWith('/production');
  });

  it('resolve() yields the landing route once loaded() settles, without navigating', async () => {
    const { loadedSig, navigateByUrl, load } = configureTestBed({
      loaded: false,
      defaultRedirection: '/production',
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    const route = service.resolve(null);
    expect(load).toHaveBeenCalledOnce();
    loadedSig.set(true);
    flush();

    expect(await route).toBe('/production');
    expect(service.sidebarIntent()).toEqual({ kind: 'collapse' });
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('resolve() falls back to the explicit redirect when the load never settles', async () => {
    vi.useFakeTimers();
    try {
      const { navigateByUrl } = configureTestBed({
        loaded: false,
        defaultRedirection: '/production',
        hasHiddenVerticalNavigation: false,
      });
      const service = TestBed.inject(LandingResolverService);

      const route = service.resolve('/iam/accounts');
      vi.advanceTimersByTime(LANDING_WAIT_TIMEOUT_MS);

      expect(await route).toBe('/iam/accounts');
      expect(navigateByUrl).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a stale TRUE readiness buffered from a PREVIOUS session cannot short-circuit the wait — apply() re-arms it itself via load()', () => {
    const { loadedSig, defaultRedirectionSig, navigateByUrl, load } = configureTestBed({
      loaded: true,
      defaultRedirection: '/old-session-route',
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);

    expect(load).toHaveBeenCalledOnce();
    expect(loadedSig()).toBe(false);
    flush();
    expect(navigateByUrl).not.toHaveBeenCalled();

    defaultRedirectionSig.set('/new-session-route');
    loadedSig.set(true);
    flush();

    expect(navigateByUrl).toHaveBeenCalledWith('/new-session-route');
  });

  it('a load settled in FAILURE still navigates — to the explicit redirect when one was requested', () => {
    const { loadedSig, navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: null, // failure path: neutral/blank signals
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply('/reports/overview');
    loadedSig.set(true); // settles in failure
    flush();

    expect(navigateByUrl).toHaveBeenCalledWith('/reports/overview');
  });

  it('a load settled in FAILURE with no explicit redirect navigates to the application root', () => {
    const { loadedSig, navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(navigateByUrl).toHaveBeenCalledWith('/');
  });
});

describe('LandingResolverService — a load that NEVER settles still navigates, bounded by LANDING_WAIT_TIMEOUT_MS', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('navigates once, to the explicit redirect, once the timeout elapses — raising no sidebar intent', () => {
    vi.useFakeTimers();
    const { navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      // Even a session that WOULD hide the navigation must not raise the intent on timeout — the
      // resolver never actually learned the account's real preferences.
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply('/reports/overview');
    expect(navigateByUrl).not.toHaveBeenCalled();

    vi.advanceTimersByTime(LANDING_WAIT_TIMEOUT_MS);
    flush();

    expect(navigateByUrl).toHaveBeenCalledOnce();
    expect(navigateByUrl).toHaveBeenCalledWith('/reports/overview');
    expect(service.sidebarIntent()).toBeNull();
  });

  it('navigates to the application root on timeout when no explicit redirect was requested', () => {
    vi.useFakeTimers();
    const { navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    vi.advanceTimersByTime(LANDING_WAIT_TIMEOUT_MS);
    flush();

    expect(navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('does NOT navigate a second time if the account settles just BEFORE the timeout, once the timer would otherwise have fired', () => {
    vi.useFakeTimers();
    const { loadedSig, navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: '/production',
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(navigateByUrl).toHaveBeenCalledTimes(1);
    expect(navigateByUrl).toHaveBeenCalledWith('/production');

    // Advance past where the timeout WOULD have fired — it must have been cleared already.
    vi.advanceTimersByTime(LANDING_WAIT_TIMEOUT_MS);
    flush();

    expect(navigateByUrl).toHaveBeenCalledTimes(1);
  });
});

describe('LandingResolverService — sidebar intent: raised, and reset at the top of every apply() (no leak across materializations)', () => {
  it('raises {kind:"collapse"} exactly once when hasHiddenVerticalNavigation() is true', () => {
    const { loadedSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    expect(service.sidebarIntent()).toBeNull();

    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(service.sidebarIntent()).toEqual({ kind: 'collapse' });
  });

  it('raises no intent when hasHiddenVerticalNavigation() is false and nothing is pending restoration', () => {
    const { loadedSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    loadedSig.set(true);
    flush();

    // Non-tautological: if the implementation always raised the intent, this would fail.
    expect(service.sidebarIntent()).toBeNull();
  });

  it('an UNCONSUMED collapse intent from one materialization does not leak into a later, unrelated one that does not request it', () => {
    const { loadedSig, hasHiddenVerticalNavigationSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    // First materialization raises the intent but NOTHING ever acknowledges it — simulates a role
    // redirection that leaves the admin layout entirely (e.g. `/signed-out`), so no `AppSidebar`
    // instance ever mounts to consume it.
    service.apply(null);
    loadedSig.set(true);
    flush();
    expect(service.sidebarIntent()).toEqual({ kind: 'collapse' });

    // Second materialization: an unrelated session whose role does not hide the navigation.
    hasHiddenVerticalNavigationSig.set(false);
    service.apply(null);

    // Non-tautological: without resetting the intent at the TOP of apply(), this would still read
    // {kind:'collapse'} here — a stale instruction bleeding into a session that never asked for it,
    // visible to any `AppSidebar` that mounts before the second load even settles.
    expect(service.sidebarIntent()).toBeNull();

    loadedSig.set(true);
    flush();
    expect(service.sidebarIntent()).toBeNull();
  });
});

describe('LandingResolverService — a forced collapse is undone by the next materialization that does not request it', () => {
  it('emits {kind:"restore", open} once a snapshot exists and a later materialization requests no collapse', () => {
    const { loadedSig, hasHiddenVerticalNavigationSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    // Materialization 1: forces a collapse. The consumer acknowledges it, snapshotting the user's
    // REAL preference (the sidebar was open) before the force.
    service.apply(null);
    loadedSig.set(true);
    flush();
    expect(service.sidebarIntent()).toEqual({ kind: 'collapse' });
    service.acknowledgeSidebarIntent({ previousOpen: true });
    expect(service.sidebarIntent()).toBeNull();

    // Materialization 2: a session whose role does NOT hide the navigation (e.g. ending the
    // impersonation of a hidden-nav account back into the operator's own, normal session).
    hasHiddenVerticalNavigationSig.set(false);
    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(service.sidebarIntent()).toEqual({ kind: 'restore', open: true });
  });

  it('clears the snapshot once restored — a THIRD materialization with no collapse request raises nothing further', () => {
    const { loadedSig, hasHiddenVerticalNavigationSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    loadedSig.set(true);
    flush();
    service.acknowledgeSidebarIntent({ previousOpen: true });

    hasHiddenVerticalNavigationSig.set(false);
    service.apply(null);
    loadedSig.set(true);
    flush();
    expect(service.sidebarIntent()).toEqual({ kind: 'restore', open: true });
    service.acknowledgeSidebarIntent();

    // Third materialization: the snapshot was already consumed and cleared.
    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(service.sidebarIntent()).toBeNull();
  });

  it('TWO consecutive collapse-requesting materializations keep the ORIGINAL snapshot — an already-forced ack never overwrites it', () => {
    const { loadedSig, hasHiddenVerticalNavigationSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: true,
    });
    const service = TestBed.inject(LandingResolverService);

    // First forced collapse: the TRUE original preference is `open: true`.
    service.apply(null);
    loadedSig.set(true);
    flush();
    service.acknowledgeSidebarIntent({ previousOpen: true });

    // Second materialization ALSO requests a collapse (e.g. impersonating a second hidden-nav
    // account without ever restoring in between). The sidebar is ALREADY collapsed at this point,
    // so a real consumer's snapshot would read `open: false` — the resolver must ignore it.
    service.apply(null);
    loadedSig.set(true);
    flush();
    expect(service.sidebarIntent()).toEqual({ kind: 'collapse' });
    service.acknowledgeSidebarIntent({ previousOpen: false });

    // Third materialization: no collapse requested — must restore the ORIGINAL `true`, not `false`.
    hasHiddenVerticalNavigationSig.set(false);
    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(service.sidebarIntent()).toEqual({ kind: 'restore', open: true });
  });

  it("a materialization with no collapse request and no pending snapshot raises no intent (the user's own cookie keeps ruling)", () => {
    const { loadedSig } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    loadedSig.set(true);
    flush();

    expect(service.sidebarIntent()).toBeNull();
  });
});

describe('LandingResolverService — regression coverage', () => {
  it('after navigation, toggling loaded false→true again produces NO second navigation (the wait is self-destroying)', () => {
    const { loadedSig, navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: '/production',
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply(null);
    loadedSig.set(true);
    flush();
    expect(navigateByUrl).toHaveBeenCalledTimes(1);

    loadedSig.set(false);
    loadedSig.set(true);
    flush();

    // Non-tautological: a wait that re-subscribed instead of destroying itself would fire again.
    expect(navigateByUrl).toHaveBeenCalledTimes(1);
  });

  it("apply('/first') then apply('/second') before either settles → exactly ONE navigation, to '/second'", () => {
    const { loadedSig, navigateByUrl } = configureTestBed({
      loaded: false,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
    });
    const service = TestBed.inject(LandingResolverService);

    service.apply('/first');
    service.apply('/second');
    loadedSig.set(true);
    flush();

    expect(navigateByUrl).toHaveBeenCalledTimes(1);
    expect(navigateByUrl).toHaveBeenCalledWith('/second');
  });
});
