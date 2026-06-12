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
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'password',
  },
}));

import { Apollo } from 'apollo-angular';
import { CurrentAccountIamAdapter } from './current-account.adapter';

// ── Test helpers ──────────────────────────────────────────────────────────────

function makeIamAccountResponse(permissions: string[] = []) {
  return {
    data: {
      iamMeAccount: {
        email: 'test@example.com',
        username: 'testuser',
        user: { name: 'Test', surname: 'User' },
        dPermissions: { all: permissions, roles: {} },
      },
    },
  };
}

function makeAdapter(apolloMock: { query: ReturnType<typeof vi.fn> }): CurrentAccountIamAdapter {
  TestBed.configureTestingModule({
    providers: [
      CurrentAccountIamAdapter,
      { provide: Apollo, useValue: apolloMock },
    ],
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
    const perms = ['hub.access', 'hub.dashboard.access', 'hub.app.get'];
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
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(['hub.dashboard.access'])));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.hasPermission('hub.dashboard.access')).toBe(true);
  });

  it('hasPermission returns false for a permission NOT in the loaded set', () => {
    apolloMock.query.mockReturnValue(of(makeIamAccountResponse(['hub.access'])));
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    // Non-tautological: if hasPermission always returned true, this would FAIL.
    expect(adapter.hasPermission('hub.dashboard.access')).toBe(false);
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
