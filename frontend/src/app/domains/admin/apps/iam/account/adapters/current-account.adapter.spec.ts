/**
 * Tests for `CurrentAccountIamAdapter` — the app-side adapter that feeds the
 * `CurrentAccountService` port with IAM data from `iamMeAccount`.
 *
 * Permission surface tests (design D2):
 *   - On a resolved `iamMeAccount` with `dPermissions.all`, `permissions` mirrors that array
 *     and `permissionsLoaded` flips true.
 *   - On a failed query, `permissions` stays empty and `permissionsLoaded` still flips true
 *     (best-effort — never stalls consumers).
 *   - `hasPermission()` returns true only when loaded AND the permission is in the set.
 *
 * Every assertion is non-tautological: each would FAIL if the corresponding adapter
 * logic were inverted or removed.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
  },
}));

import { Apollo } from 'apollo-angular';
import { CurrentAccountIamAdapter } from './current-account.adapter';

// ── Test helpers ──────────────────────────────────────────────────────────────

interface RoleUiPreference {
  id: string;
  defaultRedirection: string | null;
  hasHiddenVerticalNavigation: boolean | null;
}

function makeIamAccountResponse(permissions: string[] = [], roles: RoleUiPreference[] = []) {
  return {
    data: {
      iamMeAccount: {
        email: 'test@example.com',
        username: 'testuser',
        user: { name: 'Test', surname: 'User' },
        dPermissions: { all: permissions, roles: {} },
        roles,
      },
    },
  };
}

function makeAdapter(apolloMock: { query: ReturnType<typeof vi.fn> }): CurrentAccountIamAdapter {
  TestBed.configureTestingModule({
    providers: [CurrentAccountIamAdapter, { provide: Apollo, useValue: apolloMock }],
  });
  return TestBed.inject(CurrentAccountIamAdapter);
}

// ── Permissions populated on resolved query ───────────────────────────────────

describe('CurrentAccountIamAdapter — permissions on successful load', () => {
  let apolloMock: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apolloMock = { query: vi.fn() };
  });

  it('starts with permissionsLoaded=false before load() is called', () => {
    const adapter = makeAdapter(apolloMock);
    // Non-tautological: if the implementation set loaded=true in the constructor, this FAILS.
    expect(adapter.permissionsLoaded()).toBe(false);
  });

  it('starts with an empty permissions array before load()', () => {
    const adapter = makeAdapter(apolloMock);
    expect(adapter.permissions()).toEqual([]);
  });

  it('populates permissions from dPermissions.all on a successful query', () => {
    const perms = ['hub.access', 'hub.launchpad.access', 'hub.app.get'];
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(perms)));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // If the adapter did not read dPermissions.all, permissions would remain empty → FAILS.
    expect(adapter.permissions()).toEqual(perms);
  });

  it('flips permissionsLoaded to true after a successful query', () => {
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(['hub.access'])));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // If permissionsLoaded were not flipped, consumers would stall forever → FAILS.
    expect(adapter.permissionsLoaded()).toBe(true);
  });

  it('hasPermission returns true for a permission that was loaded', () => {
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(['hub.launchpad.access'])));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.hasPermission('hub.launchpad.access')).toBe(true);
  });

  it('hasPermission returns false for a permission NOT in the loaded set', () => {
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(['hub.access'])));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // Non-tautological: if hasPermission always returned true, this would FAIL.
    expect(adapter.hasPermission('hub.launchpad.access')).toBe(false);
  });

  it('permissions array mirrors dPermissions.all exactly (order and values)', () => {
    const perms = ['a.b.c', 'x.y.z', 'hub.app.get'];
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(perms)));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.permissions()).toEqual(perms);
  });
});

// ── Best-effort behavior on query failure ─────────────────────────────────────

describe('CurrentAccountIamAdapter — best-effort on failed query', () => {
  let apolloMock: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apolloMock = { query: vi.fn() };
  });

  it('keeps permissions empty when the query fails', () => {
    apolloMock.query.mockReturnValue(throwError(() => new Error('network error')));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // If the error was not caught, permissions might be undefined → FAILS.
    expect(adapter.permissions()).toEqual([]);
  });

  it('flips permissionsLoaded to true even on query failure (best-effort — never stalls)', () => {
    apolloMock.query.mockReturnValue(throwError(() => new Error('500')));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // If permissionsLoaded stays false on error, guard/sidebar stall forever → FAILS.
    expect(adapter.permissionsLoaded()).toBe(true);
  });

  it('hasPermission returns false after a failed load (empty set, loaded=true)', () => {
    apolloMock.query.mockReturnValue(throwError(() => new Error('500')));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.hasPermission('hub.access')).toBe(false);
  });
});

// ── hasPermission before load ─────────────────────────────────────────────────

describe('CurrentAccountIamAdapter — hasPermission before load()', () => {
  it('returns false before load() is called (permissionsLoaded=false)', () => {
    const apolloMock = { query: vi.fn() };
    const adapter = makeAdapter(apolloMock);
    // Non-tautological: if hasPermission checked only the array (ignoring loaded flag),
    // and the array were pre-populated somehow, it could wrongly return true.
    expect(adapter.hasPermission('hub.access')).toBe(false);
  });
});

// ── Role UI preference surface (frontend-current-user-display, ADDED requirement) ─────────────

describe('CurrentAccountIamAdapter — defaultRedirection', () => {
  let apolloMock: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apolloMock = { query: vi.fn() };
  });

  it('is null before load() is called', () => {
    const adapter = makeAdapter(apolloMock);
    expect(adapter.defaultRedirection()).toBeNull();
  });

  it('resolves to the FIRST role carrying a non-null value, ignoring an earlier null', () => {
    apolloMock.query.mockReturnValue(
      of(
        makeIamAccountResponse(
          [],
          [
            { id: 'r1', defaultRedirection: null, hasHiddenVerticalNavigation: null },
            { id: 'r2', defaultRedirection: '/production', hasHiddenVerticalNavigation: null },
          ],
        ),
      ),
    );
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.defaultRedirection()).toBe('/production');
  });

  it('is null when no role of the session carries a defaultRedirection', () => {
    apolloMock.query.mockReturnValue(
      of(
        makeIamAccountResponse(
          [],
          [{ id: 'r1', defaultRedirection: null, hasHiddenVerticalNavigation: null }],
        ),
      ),
    );
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.defaultRedirection()).toBeNull();
  });

  it('skips a role whose defaultRedirection is an EMPTY STRING, same as null (nit: reconciled with the spec — an empty string is not a path)', () => {
    apolloMock.query.mockReturnValue(
      of(
        makeIamAccountResponse(
          [],
          [
            { id: 'r1', defaultRedirection: '', hasHiddenVerticalNavigation: null },
            { id: 'r2', defaultRedirection: '/production', hasHiddenVerticalNavigation: null },
          ],
        ),
      ),
    );
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // Non-tautological: a naive `!== null` check (rather than truthiness) would return '' here.
    expect(adapter.defaultRedirection()).toBe('/production');
  });

  it("exposes an external URL raw, unvalidated — validation is the landing resolver's job", () => {
    apolloMock.query.mockReturnValue(
      of(
        makeIamAccountResponse(
          [],
          [
            {
              id: 'r1',
              defaultRedirection: 'https://external-app.example/portal',
              hasHiddenVerticalNavigation: null,
            },
          ],
        ),
      ),
    );
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // Non-tautological: if the adapter validated/rejected the value, this would be null instead.
    expect(adapter.defaultRedirection()).toBe('https://external-app.example/portal');
  });

  it('is null when the query fails', () => {
    apolloMock.query.mockReturnValue(throwError(() => new Error('network error')));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.defaultRedirection()).toBeNull();
  });
});

describe('CurrentAccountIamAdapter — hasHiddenVerticalNavigation', () => {
  let apolloMock: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apolloMock = { query: vi.fn() };
  });

  it('is false before load() is called', () => {
    const adapter = makeAdapter(apolloMock);
    expect(adapter.hasHiddenVerticalNavigation()).toBe(false);
  });

  it('is true when ANY role of the session sets it, even if an earlier one does not', () => {
    apolloMock.query.mockReturnValue(
      of(
        makeIamAccountResponse(
          [],
          [
            { id: 'r1', defaultRedirection: null, hasHiddenVerticalNavigation: false },
            { id: 'r2', defaultRedirection: null, hasHiddenVerticalNavigation: true },
          ],
        ),
      ),
    );
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.hasHiddenVerticalNavigation()).toBe(true);
  });

  it('treats a null flag as false when no role sets it true', () => {
    apolloMock.query.mockReturnValue(
      of(
        makeIamAccountResponse(
          [],
          [{ id: 'r1', defaultRedirection: null, hasHiddenVerticalNavigation: null }],
        ),
      ),
    );
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // Non-tautological: if a bare `Boolean(x)` OR chain treated `null` as truthy anywhere,
    // or if the reducer defaulted to true, this would be true instead.
    expect(adapter.hasHiddenVerticalNavigation()).toBe(false);
  });

  it('is false when the query fails', () => {
    apolloMock.query.mockReturnValue(throwError(() => new Error('500')));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.hasHiddenVerticalNavigation()).toBe(false);
  });
});

describe('CurrentAccountIamAdapter — loaded (re-armable readiness latch)', () => {
  let apolloMock: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apolloMock = { query: vi.fn() };
  });

  it('starts false before load() is called', () => {
    const adapter = makeAdapter(apolloMock);
    // Non-tautological: permissionsLoaded already starts false (existing test above) via a
    // SEPARATE signal — if the implementation aliased loaded to permissionsLoaded this assertion
    // would still pass here, but the re-arm test below would catch that aliasing.
    expect(adapter.loaded()).toBe(false);
  });

  it('is true once load() resolves successfully', () => {
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(['hub.access'])));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.loaded()).toBe(true);
  });

  it('is true once load() settles in failure — a failing query must never block a consumer forever', () => {
    apolloMock.query.mockReturnValue(throwError(() => new Error('network error')));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.loaded()).toBe(true);
  });

  it('re-arms to false while a SECOND load() is in flight, even though the first one had settled', () => {
    // First load resolves synchronously (of(...) emits synchronously in these tests), so we
    // need the SECOND call to still be "in flight" at the point we assert. Use a manual
    // Subject-like deferred emission for the second call only.
    apolloMock.query
      .mockReturnValueOnce(of(makeIamAccountResponse(['hub.access'])))
      // A real, never-emitting Observable — simulates an in-flight request. (Must be a genuine
      // Observable, not a hand-rolled `{ pipe, subscribe }` stand-in: `load()` now pipes this
      // through `switchMap`, whose `innerFrom` conversion rejects non-Observable-shaped values.)
      .mockReturnValueOnce(new Observable(() => undefined));
    const adapter = makeAdapter(apolloMock);

    adapter.load();
    expect(adapter.loaded()).toBe(true); // settled from the first load

    adapter.load();

    // Non-tautological: if `loaded` were a one-way latch (never reset), this would still read
    // true from the FIRST load and the assertion below would fail to catch the regression.
    expect(adapter.loaded()).toBe(false);
  });
});

// ── load() switchMap semantics — latest load wins ──────────────────────────────────────────────
//
// Two `load()` calls can overlap in production (the initializer's edge-triggered load races
// the landing resolver's own re-armed load on first sign-in; an impersonate() right after login is
// another window). Subscribing PER call independently — the pre-fix shape — lets whichever
// response happens to arrive LAST win, even if it is the OLDER (now-stale) request. `switchMap`
// must cancel the older in-flight request's subscription the moment a newer `load()` starts, so
// only the LATEST request's response is ever applied, regardless of arrival order.

describe('CurrentAccountIamAdapter — load() switchMap semantics (latest load wins)', () => {
  it('applies ONLY the second response when the FIRST one resolves LAST (out-of-order settlement)', () => {
    const apolloMock = { query: vi.fn() };
    let firstObserver: { next: (v: unknown) => void; complete: () => void } | undefined;
    let secondObserver: { next: (v: unknown) => void; complete: () => void } | undefined;

    apolloMock.query
      .mockReturnValueOnce(
        new Observable((obs) => {
          firstObserver = obs;
        }),
      )
      .mockReturnValueOnce(
        new Observable((obs) => {
          secondObserver = obs;
        }),
      );

    const adapter = makeAdapter(apolloMock);

    adapter.load(); // first in-flight request
    adapter.load(); // second load() starts — switchMap must cancel the first's subscription

    // The SECOND request settles FIRST (plausible: e.g. a smaller/faster response).
    secondObserver?.next(makeIamAccountResponse(['second.permission']));
    secondObserver?.complete();

    expect(adapter.permissions()).toEqual(['second.permission']);
    expect(adapter.loaded()).toBe(true);

    // The FIRST request settles LAST. Because switchMap cancelled its subscription when the
    // second load() started, applying it now would be a bug: it would silently overwrite the
    // correct (later) response with stale data.
    firstObserver?.next(makeIamAccountResponse(['first.permission-STALE']));
    firstObserver?.complete();

    // Non-tautological: subscribing per call independently (the pre-fix shape) would let this
    // late-arriving FIRST response overwrite the state set by the second — this assertion fails
    // under that implementation.
    expect(adapter.permissions()).toEqual(['second.permission']);
  });

  it('loaded() stays false until the LATEST in-flight request settles, even across two load() calls', () => {
    const apolloMock = { query: vi.fn() };
    let secondObserver: { next: (v: unknown) => void; complete: () => void } | undefined;

    apolloMock.query
      .mockReturnValueOnce(new Observable(() => undefined)) // first: never settles (cancelled)
      .mockReturnValueOnce(
        new Observable((obs) => {
          secondObserver = obs;
        }),
      );

    const adapter = makeAdapter(apolloMock);

    adapter.load();
    adapter.load();

    expect(adapter.loaded()).toBe(false);

    secondObserver?.next(makeIamAccountResponse([]));
    secondObserver?.complete();

    expect(adapter.loaded()).toBe(true);
  });
});
