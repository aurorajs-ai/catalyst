/**
 * Tests for `permissionGuard(permission)`.
 *
 * Three invariants tested (design D3, D4):
 *   (a) Allows navigation when the session holds the permission.
 *   (b) Denies (redirects to `/`) when the session does not hold the permission.
 *   (c) AWAITS readiness — a navigation that fires while `permissionsLoaded` is false
 *       resolves only after permissions settle, then decides on the loaded set.
 *
 * Every assertion is non-tautological: each would FAIL if the guard logic were inverted
 * or removed.
 *
 * Uses TestBed (not plain Injector.create) because `toObservable` inside the guard
 * requires the Angular `ChangeDetectionScheduler` which is only available in a full
 * Angular test environment.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, type Observable } from 'rxjs';
import { permissionGuard } from './permission.guard';
import { CurrentAccountService } from '../shared/current-account.service';

// ── Test helpers ─────────────────────────────────────────────────────────────

function makeRoute(): ActivatedRouteSnapshot {
  return {} as ActivatedRouteSnapshot;
}

function makeState(): RouterStateSnapshot {
  return {} as RouterStateSnapshot;
}

/**
 * Run the guard in the current TestBed injection context and return the resolved value.
 */
async function runGuard(permission: string): Promise<boolean | UrlTree> {
  const guard = permissionGuard(permission);
  const rawResult = TestBed.runInInjectionContext(() => guard(makeRoute(), makeState()));
  if (isObservable(rawResult)) {
    return firstValueFrom(rawResult as Observable<boolean | UrlTree>);
  }
  if (rawResult instanceof Promise) {
    return rawResult as Promise<boolean | UrlTree>;
  }
  return rawResult as boolean | UrlTree;
}

// Sentinel UrlTree used by the Router mock to represent the "/" redirect
const LANDING_TREE = Symbol('/') as unknown as UrlTree;

// ── Suite factory — builds the TestBed for each scenario ─────────────────────

function configureTestBed(permissions: string[], loaded: boolean) {
  const permsSig = signal<readonly string[]>(permissions);
  const loadedSig = signal(loaded);

  const fakeAccount = {
    displayName: signal(''),
    email: signal(''),
    permissions: permsSig,
    permissionsLoaded: loadedSig,
    hasPermission: (p: string) => loadedSig() && permsSig().includes(p),
    load: () => undefined,
    // expose the writable signals so tests can flip them
    _permsSig: permsSig,
    _loadedSig: loadedSig,
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: CurrentAccountService, useValue: fakeAccount },
      {
        provide: Router,
        useValue: {
          parseUrl: (url: string) => (url === '/' ? LANDING_TREE : (url as unknown as UrlTree)),
        },
      },
    ],
  });

  return fakeAccount;
}

// ── (a) Allow when the permission is held ────────────────────────────────────

describe('permissionGuard — allows navigation when permission is held', () => {
  beforeEach(() => {
    configureTestBed(['hub.dashboard.access'], true);
  });

  it('returns true when the session holds the required permission', async () => {
    const result = await runGuard('hub.dashboard.access');
    // If the guard logic were inverted, it would return the UrlTree instead → test FAILS.
    expect(result).toBe(true);
  });

  it('returns true for a permission that is held among multiple', async () => {
    configureTestBed(['hub.access', 'hub.dashboard.access', 'hub.app.get'], true);
    const result = await runGuard('hub.app.get');
    expect(result).toBe(true);
  });
});

// ── (b) Deny + redirect when permission is absent ────────────────────────────

describe('permissionGuard — redirects when permission is absent', () => {
  beforeEach(() => {
    configureTestBed([], true); // loaded, but no permissions
  });

  it('returns the "/" UrlTree when the session does NOT hold the required permission', async () => {
    const result = await runGuard('hub.dashboard.access');
    // If the guard logic were removed (always returns true), the LANDING_TREE check FAILS.
    expect(result).not.toBe(true);
    expect(result).toBe(LANDING_TREE);
  });

  it('redirects when the session holds a DIFFERENT permission than required', async () => {
    configureTestBed(['hub.access'], true); // has hub.access but not hub.dashboard.access
    const result = await runGuard('hub.dashboard.access');
    expect(result).toBe(LANDING_TREE);
  });

  it('does NOT return true (prevent false positives)', async () => {
    const result = await runGuard('hub.app.get');
    expect(result).not.toBe(true);
  });
});

// ── (c) AWAITS readiness before deciding ─────────────────────────────────────

describe('permissionGuard — awaits permissionsLoaded before deciding', () => {
  it('defers resolution until permissionsLoaded flips true (async window test)', async () => {
    // Start with loaded=false — guard must NOT decide immediately
    const account = configureTestBed([], false);

    const guardPromise = runGuard('hub.dashboard.access');

    // Settle the permissions AFTER guard started — simulate the async me-query resolving
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        account._permsSig.set(['hub.dashboard.access']);
        account._loadedSig.set(true);
        resolve();
      }, 10);
    });

    const result = await guardPromise;
    // Guard waited for loadedSig=true and then found the permission → allow
    // If the guard did NOT await, it would have decided on empty perms → LANDING_TREE → FAIL.
    expect(result).toBe(true);
  });

  it('redirects when permissions resolve WITHOUT the required permission', async () => {
    const account = configureTestBed([], false);

    const guardPromise = runGuard('hub.dashboard.access');

    await new Promise<void>((resolve) => {
      setTimeout(() => {
        account._permsSig.set([]); // loaded but still no perms
        account._loadedSig.set(true);
        resolve();
      }, 10);
    });

    const result = await guardPromise;
    // Guard waited and then decided: no permission → redirect.
    // If the guard resolved immediately (before waiting), it might have seen loaded=false
    // and returned false from hasPermission() → redirect anyway, but for the WRONG reason.
    // The second test below covers that the reason is the post-load check, not the pre-load empty.
    expect(result).toBe(LANDING_TREE);
  });

  it('allows when permissions resolve WITH the permission (post-await decision uses loaded set)', async () => {
    // This test specifically proves the guard decision is made on the POST-load set,
    // not on the pre-load empty set.
    const account = configureTestBed([], false);

    const guardPromise = runGuard('hub.app.get');

    await new Promise<void>((resolve) => {
      setTimeout(() => {
        account._permsSig.set(['hub.app.get']); // grant the permission on load
        account._loadedSig.set(true);
        resolve();
      }, 10);
    });

    const result = await guardPromise;
    expect(result).toBe(true);
  });
});
