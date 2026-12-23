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
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
  },
}));

import { SessionStore } from '@aurora/modules/authentication';
import { LangService } from '@aurora/modules/lang';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { type CoreLang } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { ACCOUNT_PROFILE_DESCRIPTION_ID } from '../data-access/account-profile.derive';
import { AccountProfileDialog } from '../features/account-profile-dialog.component';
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

/** A `SessionStore` stand-in: only the `authenticated` signal the adapter watches. */
function makeSessionStore(authenticated = true) {
  return { authenticated: signal(authenticated) };
}

function makeAdapter(apolloMock: { query: ReturnType<typeof vi.fn> }): CurrentAccountIamAdapter {
  TestBed.configureTestingModule({
    providers: [
      CurrentAccountIamAdapter,
      { provide: SessionStore, useValue: makeSessionStore() },
      { provide: Apollo, useValue: apolloMock },
      { provide: TranslocoService, useValue: { setActiveLang: vi.fn() } },
      { provide: LangService, useValue: { panel: signal([]), load: vi.fn() } },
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

// ── Avatar surface and profile action (frontend-current-user-display, change
//    add-iam-account-self-service-profile) ──────────────────────────────────────────────────────

const PHOTO = 'data:image/webp;base64,UklGRg==';

function makeProfileResponse(
  overrides: { user?: Record<string, unknown> | null; avatar?: string | null } = {},
) {
  const { user, avatar } = {
    user: { id: 'u1', name: 'Ana', surname: 'López', mobile: null, langId: null },
    avatar: PHOTO,
    ...overrides,
  };
  return {
    data: {
      iamMeAccount: {
        id: 'acc-1',
        email: 'ana@example.com',
        username: 'svc-sync',
        user,
        dPermissions: { all: [], roles: {} },
        roles: [],
      },
      iamMeAvatarAccount: avatar,
    },
  };
}

function makeAdapterWithDialog(
  apolloMock: { query: ReturnType<typeof vi.fn> },
  dialogMock: { open: ReturnType<typeof vi.fn> } = { open: vi.fn() },
): CurrentAccountIamAdapter {
  TestBed.configureTestingModule({
    providers: [
      CurrentAccountIamAdapter,
      { provide: SessionStore, useValue: makeSessionStore() },
      { provide: Apollo, useValue: apolloMock },
      { provide: HlmDialogService, useValue: dialogMock },
      { provide: TranslocoService, useValue: { setActiveLang: vi.fn() } },
      { provide: LangService, useValue: { panel: signal([]), load: vi.fn() } },
    ],
  });
  return TestBed.inject(CurrentAccountIamAdapter);
}

describe('CurrentAccountIamAdapter — avatar surface', () => {
  it('is blank before load()', () => {
    const adapter = makeAdapterWithDialog({ query: vi.fn() });

    expect(adapter.accountId()).toBeNull();
    expect(adapter.avatarSrc()).toBeNull();
    expect(adapter.initials()).toBe('');
  });

  it('exposes the account id, the photo data URI and the initials after load()', () => {
    const apolloMock = { query: vi.fn().mockReturnValue(of(makeProfileResponse())) };
    const adapter = makeAdapterWithDialog(apolloMock);

    adapter.load();

    expect(adapter.accountId()).toBe('acc-1');
    expect(adapter.avatarSrc()).toBe(PHOTO);
    expect(adapter.initials()).toBe('AL');
  });

  it('keeps avatarSrc null when the user has no photo, and still derives the initials', () => {
    const apolloMock = {
      query: vi.fn().mockReturnValue(of(makeProfileResponse({ avatar: null }))),
    };
    const adapter = makeAdapterWithDialog(apolloMock);

    adapter.load();

    expect(adapter.avatarSrc()).toBeNull();
    expect(adapter.initials()).toBe('AL');
  });

  it('falls back to the username initial for an account without user', () => {
    const apolloMock = {
      query: vi.fn().mockReturnValue(of(makeProfileResponse({ user: null, avatar: null }))),
    };
    const adapter = makeAdapterWithDialog(apolloMock);

    adapter.load();

    expect(adapter.initials()).toBe('S');
  });

  it('replaces the photo when a later load() brings another one', () => {
    const apolloMock = {
      query: vi
        .fn()
        .mockReturnValueOnce(of(makeProfileResponse()))
        .mockReturnValueOnce(of(makeProfileResponse({ avatar: null }))),
    };
    const adapter = makeAdapterWithDialog(apolloMock);

    adapter.load();
    adapter.load();

    expect(adapter.avatarSrc()).toBeNull();
  });

  it('loads the account and the photo in ONE document (one HTTP request per session load)', () => {
    const apolloMock = { query: vi.fn().mockReturnValue(of(makeProfileResponse())) };
    const adapter = makeAdapterWithDialog(apolloMock);

    adapter.load();

    expect(apolloMock.query).toHaveBeenCalledOnce();
    const document = apolloMock.query.mock.calls[0][0].query as {
      definitions: { selectionSet: { selections: { name: { value: string } }[] } }[];
    };
    const roots = document.definitions[0].selectionSet.selections.map((s) => s.name.value);
    expect(roots).toEqual(expect.arrayContaining(['iamMeAccount', 'iamMeAvatarAccount']));
  });

  it('stays blank when the query fails', () => {
    const apolloMock = { query: vi.fn().mockReturnValue(throwError(() => new Error('500'))) };
    const adapter = makeAdapterWithDialog(apolloMock);

    adapter.load();

    expect(adapter.accountId()).toBeNull();
    expect(adapter.avatarSrc()).toBeNull();
    expect(adapter.initials()).toBe('');
  });
});

describe('CurrentAccountIamAdapter — openProfile()', () => {
  it('opens the profile dialog with the loaded account as its context', async () => {
    const apolloMock = { query: vi.fn().mockReturnValue(of(makeProfileResponse())) };
    const dialogMock = { open: vi.fn() };
    const adapter = makeAdapterWithDialog(apolloMock, dialogMock);
    adapter.load();

    adapter.openProfile();

    await vi.waitFor(() => expect(dialogMock.open).toHaveBeenCalledOnce());
    const [component, options] = dialogMock.open.mock.calls[0];
    expect(component).toBe(AccountProfileDialog);
    expect(options.context.account).toEqual(makeProfileResponse().data.iamMeAccount);
  });

  // Spartan registers the description after the container's first check (NG0100 in dev mode);
  // a fixed aria-describedby passed at open time keeps the container binding stable.
  it('opens the dialog already described by the profile description', async () => {
    const dialogMock = { open: vi.fn() };
    const adapter = makeAdapterWithDialog(
      { query: vi.fn().mockReturnValue(of(makeProfileResponse())) },
      dialogMock,
    );
    adapter.load();

    adapter.openProfile();

    await vi.waitFor(() => expect(dialogMock.open).toHaveBeenCalledOnce());
    expect(dialogMock.open.mock.calls[0][1].ariaDescribedBy).toBe(ACCOUNT_PROFILE_DESCRIPTION_ID);
  });

  it('opens nothing until it is called', () => {
    const dialogMock = { open: vi.fn() };
    makeAdapterWithDialog({ query: vi.fn() }, dialogMock);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });
});

// ── Sign-out clears the account ───────────────────────────────────────────────

describe('CurrentAccountIamAdapter — sign-out', () => {
  let apolloMock: { query: ReturnType<typeof vi.fn> };
  let sessionStore: ReturnType<typeof makeSessionStore>;

  function makeSessionAdapter(): CurrentAccountIamAdapter {
    TestBed.configureTestingModule({
      providers: [
        CurrentAccountIamAdapter,
        { provide: SessionStore, useValue: sessionStore },
        { provide: Apollo, useValue: apolloMock },
        { provide: TranslocoService, useValue: { setActiveLang: vi.fn() } },
        { provide: LangService, useValue: { panel: signal([]), load: vi.fn() } },
      ],
    });
    return TestBed.inject(CurrentAccountIamAdapter);
  }

  beforeEach(() => {
    apolloMock = { query: vi.fn().mockReturnValue(of(makeProfileResponse())) };
    sessionStore = makeSessionStore();
  });

  it('keeps the loaded account while the session stays authenticated', () => {
    const adapter = makeSessionAdapter();
    adapter.load();

    TestBed.tick();

    // Non-tautological: an effect that cleared on every run would blank the account here.
    expect(adapter.accountId()).toBe('acc-1');
  });

  it('returns accountId, displayName, email and permissions to their no-session values', () => {
    apolloMock.query.mockReturnValue(
      of({
        data: {
          ...makeProfileResponse().data,
          iamMeAccount: {
            ...makeProfileResponse().data.iamMeAccount,
            dPermissions: { all: ['hub.access'], roles: {} },
          },
        },
      }),
    );
    const adapter = makeSessionAdapter();
    adapter.load();
    TestBed.tick();
    expect(adapter.accountId()).toBe('acc-1');

    sessionStore.authenticated.set(false);
    TestBed.tick();

    // Each assertion FAILS if the adapter keeps the previous account after sign-out.
    expect(adapter.accountId()).toBeNull();
    expect(adapter.displayName()).toBe('');
    expect(adapter.email()).toBe('');
    expect(adapter.permissions()).toEqual([]);
    expect(adapter.hasPermission('hub.access')).toBe(false);
    expect(adapter.avatarSrc()).toBeNull();
    expect(adapter.initials()).toBe('');
  });

  it('loads a new account after a sign-out followed by a sign-in', () => {
    const adapter = makeSessionAdapter();
    adapter.load();
    TestBed.tick();
    sessionStore.authenticated.set(false);
    TestBed.tick();
    // Without this, the final assertion would pass even if sign-out cleared nothing.
    expect(adapter.accountId()).toBeNull();

    sessionStore.authenticated.set(true);
    adapter.load();
    TestBed.tick();

    expect(adapter.accountId()).toBe('acc-1');
  });
});

// ── Profile language as the panel language ────────────────────────────────────

describe('CurrentAccountIamAdapter — profile language preference', () => {
  const es = { id: 'lang-es', iso6392: 'spa' } as CoreLang;
  const en = { id: 'lang-en', iso6392: 'eng' } as CoreLang;

  let apolloMock: { query: ReturnType<typeof vi.fn> };
  let setActiveLang: ReturnType<typeof vi.fn>;
  let panel: ReturnType<typeof signal<CoreLang[]>>;
  let langLoad: ReturnType<typeof vi.fn>;

  function accountWithLang(langId: string | null) {
    const response = makeIamAccountResponse();
    return { data: { iamMeAccount: { ...response.data.iamMeAccount, user: { langId } } } };
  }

  function makeLangAdapter(): CurrentAccountIamAdapter {
    TestBed.configureTestingModule({
      providers: [
        CurrentAccountIamAdapter,
        { provide: SessionStore, useValue: makeSessionStore() },
        { provide: Apollo, useValue: apolloMock },
        { provide: TranslocoService, useValue: { setActiveLang } },
        { provide: LangService, useValue: { panel, load: langLoad } },
      ],
    });
    return TestBed.inject(CurrentAccountIamAdapter);
  }

  beforeEach(() => {
    apolloMock = { query: vi.fn() };
    setActiveLang = vi.fn();
    panel = signal<CoreLang[]>([es, en]);
    langLoad = vi.fn().mockResolvedValue(undefined);
  });

  it('applies the mapped panel language on the first load', () => {
    apolloMock.query.mockReturnValue(of(accountWithLang('lang-en')));
    const adapter = makeLangAdapter();

    adapter.load();
    TestBed.tick();

    expect(setActiveLang).toHaveBeenCalledExactlyOnceWith('eng');
  });

  it('does not re-apply when a later load carries the same langId', () => {
    apolloMock.query.mockReturnValue(of(accountWithLang('lang-en')));
    const adapter = makeLangAdapter();
    adapter.load();
    TestBed.tick();
    setActiveLang.mockClear();

    adapter.load();
    TestBed.tick();

    // A temporary header switch must survive a reload (photo change, unchanged save).
    expect(setActiveLang).not.toHaveBeenCalled();
  });

  it('applies a later load that carries a different langId', () => {
    apolloMock.query.mockReturnValueOnce(of(accountWithLang('lang-en')));
    const adapter = makeLangAdapter();
    adapter.load();
    TestBed.tick();
    setActiveLang.mockClear();

    apolloMock.query.mockReturnValueOnce(of(accountWithLang('lang-es')));
    adapter.load();
    TestBed.tick();

    expect(setActiveLang).toHaveBeenCalledExactlyOnceWith('spa');
  });

  it('keeps the active language when the user has no langId', () => {
    apolloMock.query.mockReturnValue(of(accountWithLang(null)));
    const adapter = makeLangAdapter();

    adapter.load();
    TestBed.tick();

    expect(setActiveLang).not.toHaveBeenCalled();
  });

  it('keeps the active language when the langId is not a panel language', () => {
    apolloMock.query.mockReturnValue(of(accountWithLang('lang-xx')));
    const adapter = makeLangAdapter();

    adapter.load();
    TestBed.tick();

    expect(setActiveLang).not.toHaveBeenCalled();
  });

  it('applies the language once the panel langs arrive after the account', () => {
    panel.set([]);
    apolloMock.query.mockReturnValue(of(accountWithLang('lang-en')));
    const adapter = makeLangAdapter();

    adapter.load();
    TestBed.tick();
    expect(setActiveLang).not.toHaveBeenCalled();
    expect(langLoad).toHaveBeenCalled();

    panel.set([es, en]);
    TestBed.tick();

    expect(setActiveLang).toHaveBeenCalledExactlyOnceWith('eng');
  });

  it('drops a pending language when a later load clears the langId', () => {
    panel.set([]);
    apolloMock.query.mockReturnValueOnce(of(accountWithLang('lang-en')));
    const adapter = makeLangAdapter();
    adapter.load();
    TestBed.tick();

    apolloMock.query.mockReturnValueOnce(of(accountWithLang(null)));
    adapter.load();
    TestBed.tick();

    panel.set([es, en]);
    TestBed.tick();

    expect(setActiveLang).not.toHaveBeenCalled();
  });

  it('applies the pending language only once when the panel changes again', () => {
    apolloMock.query.mockReturnValue(of(accountWithLang('lang-en')));
    const adapter = makeLangAdapter();
    adapter.load();
    TestBed.tick();
    setActiveLang.mockClear();

    panel.set([en, es]);
    TestBed.tick();

    expect(setActiveLang).not.toHaveBeenCalled();
  });
});

// ── Owner meta lists (user.meta[key]) ─────────────────────────────────────────

describe('CurrentAccountIamAdapter — meta lists', () => {
  function accountWithMeta(meta: unknown) {
    const response = makeIamAccountResponse();
    return { data: { iamMeAccount: { ...response.data.iamMeAccount, user: { name: 'T', meta } } } };
  }

  function setup(meta: unknown) {
    const apollo = {
      query: vi.fn().mockReturnValue(of(accountWithMeta(meta))),
      mutate: vi.fn(),
    };
    const adapter = makeAdapter(apollo);
    adapter.load();
    return { apollo, adapter };
  }

  it('metaList reads user.meta[key] as a list', () => {
    const { adapter } = setup({ tours: ['a.b', 'c.d'], other: [1] });

    expect(adapter.metaList('tours')()).toEqual(['a.b', 'c.d']);
    expect(adapter.metaList('other')()).toEqual([1]);
  });

  it('metaList is empty when meta is absent, the key is missing or its value is not a list', () => {
    const { adapter, apollo } = setup(null);
    expect(adapter.metaList('tours')()).toEqual([]);

    apollo.query.mockReturnValue(of(accountWithMeta({ tours: 'x.y' })));
    adapter.load();
    expect(adapter.metaList('tours')()).toEqual([]);
    expect(adapter.metaList('missing')()).toEqual([]);
  });

  it('addMetaItems sends iamAddMeMetaItems and does not touch the list until the server answers', () => {
    const { adapter, apollo } = setup({ tours: ['a.b'] });
    const answer = new Subject<unknown>();
    apollo.mutate.mockReturnValue(answer);

    adapter.addMetaItems('tours', 'iam.account.list');

    expect(apollo.mutate.mock.calls[0]?.[0].variables).toEqual({
      payload: { key: 'tours', items: 'iam.account.list' },
    });
    expect(adapter.metaList('tours')()).toEqual(['a.b']);
  });

  it('addMetaItems sets user.meta[key] to the list the server returns and keeps other keys', () => {
    const { adapter, apollo } = setup({ tours: ['a.b'], other: ['x'] });
    apollo.mutate.mockReturnValue(of({ data: { iamAddMeMetaItems: ['a.b', 'iam.account.list'] } }));

    adapter.addMetaItems('tours', 'iam.account.list');

    expect(adapter.metaList('tours')()).toEqual(['a.b', 'iam.account.list']);
    expect(adapter.metaList('other')()).toEqual(['x']);
  });

  it('removeMetaItems sends iamRemoveMeMetaItems and applies the returned list', () => {
    const { adapter, apollo } = setup({ tours: ['a.b', 'c.d'] });
    apollo.mutate.mockReturnValue(of({ data: { iamRemoveMeMetaItems: ['c.d'] } }));

    adapter.removeMetaItems('tours', 'a.b');

    expect(apollo.mutate.mock.calls[0]?.[0].variables).toEqual({
      payload: { key: 'tours', items: 'a.b' },
    });
    expect(adapter.metaList('tours')()).toEqual(['c.d']);
  });

  it('a failed mutation is not swallowed and leaves the list untouched', () => {
    const { adapter, apollo } = setup({ tours: ['a.b'] });
    apollo.mutate.mockReturnValue(throwError(() => new Error('refused')));
    // With no error handler, RxJS rethrows an unhandled error from a timer: it reaches the global
    // handler instead of being swallowed.
    vi.useFakeTimers();

    adapter.addMetaItems('tours', 'x.y');
    expect(() => vi.runAllTimers()).toThrow('refused');

    vi.useRealTimers();
    expect(adapter.metaList('tours')()).toEqual(['a.b']);
  });
});

describe('CurrentAccountIamAdapter — direct tenants', () => {
  const withTenants = (tenants: unknown) => ({
    data: { iamMeAccount: { ...makeIamAccountResponse().data.iamMeAccount, tenants } },
  });

  it('is empty before load()', () => {
    const adapter = makeAdapter({ query: vi.fn() });

    expect(adapter.tenants()).toEqual([]);
  });

  it('maps iamMeAccount.tenants to id and name after load()', () => {
    const apolloMock = {
      query: vi.fn().mockReturnValue(
        of(
          withTenants([
            { id: 't-1', name: 'Tenant one', __typename: 'IamTenant' },
            { id: 't-2', name: 'Tenant two', __typename: 'IamTenant' },
          ]),
        ),
      ),
    };
    const adapter = makeAdapter(apolloMock);

    adapter.load();

    expect(adapter.tenants()).toEqual([
      { id: 't-1', name: 'Tenant one' },
      { id: 't-2', name: 'Tenant two' },
    ]);
  });

  it('is empty when the account carries no tenants', () => {
    const adapter = makeAdapter({ query: vi.fn().mockReturnValue(of(withTenants(null))) });

    adapter.load();

    expect(adapter.tenants()).toEqual([]);
  });
});
