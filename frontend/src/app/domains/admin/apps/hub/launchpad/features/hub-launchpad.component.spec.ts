/**
 * TDD spec for HubLaunchpadComponent — two-independent-grids model.
 *
 * Tests cover:
 *   (a) loading state transitions.
 *   (b) favoriteApps() / otherApps() split driven by isFavorite preference.
 *   (c) Optimistic toggleFavorite (the ONLY zone transfer): flips state; reverts on error.
 *   (d) Pointer-drag layoutChange persists via saveMyLaunchpadLayout (both grids in one payload).
 *   (e) Keyboard grab/commit/cancel signal state + reorder within one grid.
 *   (f) The save payload includes BOTH groups with correct isFavorite.
 *
 * All assertions are written so they FAIL if the logic they cover is removed or inverted.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { HubApp, HubAppPreference } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import HubLaunchpadComponent from './hub-launchpad.component';

// ── Factories ─────────────────────────────────────────────────────────────────

function makeApp(overrides: Partial<HubApp>): HubApp {
  return {
    __typename: 'HubApp',
    id: 'test-id',
    rowId: 1,
    code: 'test',
    name: 'Test App',
    applicationId: 'test-application-id',
    description: null,
    url: 'https://test.example.com',
    icon: null,
    color: null,
    sort: null,
    isActive: true,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  };
}

function makePreference(overrides: Partial<HubAppPreference>): HubAppPreference {
  return {
    __typename: 'HubAppPreference',
    appId: 'test-id',
    isFavorite: false,
    x: null,
    y: null,
    ...overrides,
  };
}

// ── Helper: build an Apollo mock ─────────────────────────────────────────────

function makeApollo(
  queryFn: ReturnType<typeof vi.fn>,
  mutateFn: ReturnType<typeof vi.fn> = vi.fn().mockReturnValue(of({ data: {} })),
) {
  return { query: queryFn, mutate: mutateFn };
}

function setupComponent(
  apolloQueryFn: ReturnType<typeof vi.fn>,
  apolloMutateFn: ReturnType<typeof vi.fn> = vi.fn().mockReturnValue(of({ data: {} })),
) {
  TestBed.configureTestingModule({
    imports: [
      HubLaunchpadComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [{ provide: Apollo, useValue: makeApollo(apolloQueryFn, apolloMutateFn) }],
  });

  const fixture = TestBed.createComponent(HubLaunchpadComponent);
  const component = fixture.componentInstance;
  return { fixture, component, mutateSpy: apolloMutateFn };
}

const APP_A = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });
const APP_B = makeApp({ id: 'b', code: 'b', name: 'B', sort: 2 });
const APP_C = makeApp({ id: 'c', code: 'c', name: 'C', sort: 3 });

// ── (a) Loading state transitions ─────────────────────────────────────────────

describe('HubLaunchpadComponent — loading state', () => {
  it('(a) loading() starts true and transitions to false after the fetch succeeds', () => {
    const querySpy = vi.fn().mockReturnValue(of({ data: { objects: [APP_A] } }));

    const { component } = setupComponent(querySpy);

    expect(component.loading()).toBe(true);

    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.loading()).toBe(false);
  });

  it('(a-error) loading() becomes false and sortedApps() is [] on GraphQL error', () => {
    const querySpy = vi.fn().mockReturnValue(throwError(() => new Error('GraphQL error')));

    const { component } = setupComponent(querySpy);

    expect(component.loading()).toBe(true);

    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.loading()).toBe(false);
    expect(component.sortedApps()).toEqual([]);
  });
});

// ── (a2) Launchpad visibility query shape (BR-HUB-APP-016) ────────────────────

describe('HubLaunchpadComponent — apps query shape (Aurora Query DSL)', () => {
  it('fetches only active apps with the bare-eq DSL where (BR-HUB-APP-016 preserved)', () => {
    const querySpy = vi.fn().mockReturnValue(of({ data: { objects: [] } }));
    const { component } = setupComponent(querySpy);

    TestBed.runInInjectionContext(() => component.ngOnInit());

    // The apps fetch is the only apollo.query carrying variables.query.
    const appsCall = querySpy.mock.calls.find((call) => call[0]?.variables?.query);
    // Exact canonical Aurora Query DSL where — a regression to the Sequelize
    // `[Operator.eq]` bracketed key FAILS this deep-equal.
    expect(appsCall?.[0].variables).toEqual({
      query: { where: { isActive: { eq: true } } },
    });
  });
});

// ── (b) favoriteApps / otherApps split ───────────────────────────────────────

describe('HubLaunchpadComponent — favoriteApps / otherApps split', () => {
  it('places apps with isFavorite=true into favoriteApps() and others into otherApps()', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B] } }))
      .mockReturnValueOnce(
        of({ data: { objects: [makePreference({ appId: 'a', isFavorite: true, x: 0, y: 0 })] } }),
      );

    const { component } = setupComponent(querySpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.favoriteApps().map((a) => a.id)).toContain('a');
    expect(component.otherApps().map((a) => a.id)).not.toContain('a');
    expect(component.otherApps().map((a) => a.id)).toContain('b');
  });

  it('apps with no preference row appear in otherApps()', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const { component } = setupComponent(querySpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.favoriteApps()).toHaveLength(0);
    expect(component.otherApps().map((a) => a.id)).toContain('a');
  });
});

// ── (c) Optimistic toggleFavorite (the only zone transfer) ────────────────────

describe('HubLaunchpadComponent — optimistic toggleFavorite', () => {
  it('(c) flips isFavorite optimistically before mutation resolves', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const mutateSpy = vi
      .fn()
      .mockReturnValue(of({ data: { hubToggleFavoriteApp: { appId: 'a', isFavorite: true } } }));

    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.favoriteApps().map((a) => a.id)).not.toContain('a');

    TestBed.runInInjectionContext(() => component.toggleFavorite(APP_A));

    expect(component.favoriteApps().map((a) => a.id)).toContain('a');
    expect(mutateSpy).toHaveBeenCalledOnce();
  });

  it('(c-revert) reverts to prior state when the toggle mutation fails', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(
        of({ data: { objects: [makePreference({ appId: 'a', isFavorite: true, x: 0, y: 0 })] } }),
      );

    const mutateSpy = vi.fn().mockReturnValue(throwError(() => new Error('network error')));

    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.favoriteApps().map((a) => a.id)).toContain('a');

    TestBed.runInInjectionContext(() => component.toggleFavorite(APP_A));

    // Revert: must be favorite again — FAILS if revert logic is removed.
    expect(component.favoriteApps().map((a) => a.id)).toContain('a');
  });
});

// ── (d) Pointer-drag layoutChange persists via saveMyLaunchpadLayout ──────────

describe('HubLaunchpadComponent — pointer-drag persistence', () => {
  it('(d) onOtherLayoutChange persists via saveMyLaunchpadLayout', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const mutateSpy = vi.fn().mockReturnValue(of({ data: { hubSaveMyLaunchpadLayoutApp: true } }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    TestBed.runInInjectionContext(() =>
      component.onOtherLayoutChange([
        { id: 'a', x: 1, y: 0, cols: 1, rows: 1 },
        { id: 'b', x: 0, y: 0, cols: 1, rows: 1 },
      ]),
    );

    expect(mutateSpy).toHaveBeenCalledOnce();
  });

  it('(d-position) the persisted others tile is tagged isFavorite=false with a position', () => {
    // The exact dragged (x, y) comes from the grid's LIVE engine read at save time, which is
    // unavailable in JSDOM (no real gridstack) — that round-trip is an E2E concern. Here we pin
    // the JSDOM fallback path: the others tile is persisted, tagged isFavorite=false, with x/y
    // numbers (from the placed-items fallback). FAILS if the others grid is mis-tagged favorite.
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const mutateSpy = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    TestBed.runInInjectionContext(() =>
      component.onOtherLayoutChange([{ id: 'a', x: 2, y: 3, cols: 1, rows: 1 }]),
    );

    const items = mutateSpy.mock.calls[0][0].variables.payload.items;
    const aItem = items.find((i: { appId: string }) => i.appId === 'a');
    expect(aItem.isFavorite).toBe(false);
    expect(typeof aItem.x).toBe('number');
    expect(typeof aItem.y).toBe('number');
  });
});

// ── (e) Keyboard grab / commit / cancel ───────────────────────────────────────

describe('HubLaunchpadComponent — keyboard grab/commit/cancel', () => {
  it('(e-grab) Enter on an idle grip sets grabbedAppId to the app id', () => {
    const querySpy = vi.fn().mockReturnValue(of({ data: { objects: [] } }));
    const { component } = setupComponent(querySpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const event = new KeyboardEvent('keydown', { key: 'Enter' });
    component.onGripKeydown(event, APP_A, { id: 'a', x: 0, y: 0 }, false);

    expect(component.grabbedAppId()).toBe('a');
  });

  it('(e-cancel) Escape while grabbed clears grabbedAppId and sets announcement', () => {
    const querySpy = vi.fn().mockReturnValue(of({ data: { objects: [] } }));
    const { component } = setupComponent(querySpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const item = { id: 'a', x: 0, y: 0 };
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);
    expect(component.grabbedAppId()).toBe('a');

    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Escape' }), APP_A, item, false);

    expect(component.grabbedAppId()).toBeNull();
    expect(component.announcement()).toContain(APP_A.name);
  });

  it('(e-commit) Enter while grabbed clears grabbedAppId and persists via mutation', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const mutateSpy = vi.fn().mockReturnValue(of({ data: { hubSaveMyLaunchpadLayoutApp: true } }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const item = { id: 'a', x: 0, y: 0 };
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);

    expect(component.grabbedAppId()).toBeNull();
    expect(mutateSpy).toHaveBeenCalledOnce();
  });

  it('(e-move) ArrowRight then commit persists the NEW x position', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const mutateSpy = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const item = { id: 'a', x: 0, y: 0 };
    // Others grid (singleRow=false). Grab → right → commit.
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);
    component.onGripKeydown(
      new KeyboardEvent('keydown', { key: 'ArrowRight' }),
      APP_A,
      item,
      false,
    );
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);

    expect(component.grabbedAppId()).toBeNull();
    expect(mutateSpy).toHaveBeenCalledOnce();
    const items = mutateSpy.mock.calls[0][0].variables.payload.items;
    const aItem = items.find((i: { appId: string }) => i.appId === 'a');
    // x moved from 0 → 1; FAILS if the keyboard position is not persisted.
    expect(aItem?.x).toBe(1);
  });

  it('(e-dock-vertical) in the favorites dock, ArrowDown is a no-op (y stays 0)', () => {
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(
        of({ data: { objects: [makePreference({ appId: 'a', isFavorite: true, x: 0, y: 0 })] } }),
      );

    const mutateSpy = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const item = { id: 'a', x: 0, y: 0 };
    // Dock grip (singleRow=true). Grab → down (no-op) → commit.
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, true);
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }), APP_A, item, true);
    component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, true);

    const items = mutateSpy.mock.calls[0][0].variables.payload.items;
    const aItem = items.find((i: { appId: string }) => i.appId === 'a');
    // Dock tiles never leave row 0 — FAILS if ArrowDown moved y off 0.
    expect(aItem?.y).toBe(0);
    expect(aItem?.isFavorite).toBe(true);
  });
});

// ── (f) Save payload includes BOTH groups with correct isFavorite ─────────────

describe('HubLaunchpadComponent — save payload merges both grids', () => {
  it('(f) payload tags favorites isFavorite=true and others isFavorite=false', () => {
    // APP_A favorite (dock), APP_B + APP_C others. A drag in the others grid persists both grids.
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B, APP_C] } }))
      .mockReturnValueOnce(
        of({ data: { objects: [makePreference({ appId: 'a', isFavorite: true, x: 0, y: 0 })] } }),
      );

    const mutateSpy = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    // Drag the others grid (b, c). The dock (a) falls back to its placed items.
    TestBed.runInInjectionContext(() =>
      component.onOtherLayoutChange([
        { id: 'b', x: 0, y: 0, cols: 1, rows: 1 },
        { id: 'c', x: 1, y: 0, cols: 1, rows: 1 },
      ]),
    );

    expect(mutateSpy).toHaveBeenCalledOnce();
    const items: Array<{ appId: string; isFavorite: boolean }> =
      mutateSpy.mock.calls[0][0].variables.payload.items;

    // Both groups present — FAILS if only one grid is persisted.
    expect(items.map((i) => i.appId).sort()).toEqual(['a', 'b', 'c']);
    expect(items.find((i) => i.appId === 'a')?.isFavorite).toBe(true);
    expect(items.find((i) => i.appId === 'b')?.isFavorite).toBe(false);
    expect(items.find((i) => i.appId === 'c')?.isFavorite).toBe(false);
  });

  it('(f-revert) a failed keyboard-commit save reverts the optimistic POSITION', () => {
    // The keyboard commit DOES optimistically mutate `preferences` (the new x/y). On save failure
    // it must roll back to the pre-commit snapshot. We observe the position (not membership, which
    // an ArrowRight never changes) via a follow-up persist: after the failed commit reverts x→0,
    // a subsequent save's payload must carry the ORIGINAL x=0, not the moved x=1. FAILS if the
    // keyboard revert is removed (the payload would then carry the stuck optimistic x=1).
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B] } }))
      .mockReturnValueOnce(
        of({ data: { objects: [makePreference({ appId: 'a', isFavorite: false, x: 0, y: 0 })] } }),
      );

    // First mutation (the keyboard commit save) FAILS; later mutations succeed.
    const mutateSpy = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('save failed')))
      .mockReturnValue(of({ data: {} }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const item = { id: 'a', x: 0, y: 0 };
    // Grab → ArrowRight (x:0→1) → commit. The commit optimistically sets x=1, then the save fails
    // and reverts the prefs back to x=0.
    TestBed.runInInjectionContext(() => {
      component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);
      component.onGripKeydown(
        new KeyboardEvent('keydown', { key: 'ArrowRight' }),
        APP_A,
        item,
        false,
      );
      component.onGripKeydown(new KeyboardEvent('keydown', { key: 'Enter' }), APP_A, item, false);
    });
    expect(mutateSpy).toHaveBeenCalledOnce();
    mutateSpy.mockClear();

    // Follow-up persist (placed-items source) reflects the CURRENT prefs. If revert worked, x=0.
    TestBed.runInInjectionContext(() =>
      component.onOtherLayoutChange([{ id: 'a', x: 0, y: 0, cols: 1, rows: 1 }]),
    );
    const items = mutateSpy.mock.calls[0][0].variables.payload.items;
    const aItem = items.find((i: { appId: string }) => i.appId === 'a');
    expect(aItem.x).toBe(0);
  });

  it('(f-no-dup) the save payload partitions each app into exactly ONE grid after a star toggle', () => {
    // Pins the partition invariant: after a star toggle moves APP_A from others → favorites,
    // the merged payload places each appId in exactly ONE grid (no app tagged both true and false).
    // A duplicated appId is what triggers the backend 400 `duplicateAppId`.
    //
    // SCOPE: this exercises the placed-items / `groupApps` partition path. In JSDOM the grid
    // viewChildren are undefined (no `fixture.detectChanges()` and gridstack cannot run), so
    // `persistBothGrids('live')` takes the placed-items fallback — the live `readLiveLayout()`
    // de-dup is only verifiable end-to-end. This is intentional: the unit layer pins the partition,
    // E2E pins the live engine read.
    const querySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } })); // both start as others

    const mutateSpy = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupComponent(querySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    // Star APP_A → it moves to favorites (this calls the toggle mutation, not the save).
    TestBed.runInInjectionContext(() => component.toggleFavorite(APP_A));
    expect(component.favoriteApps().map((a) => a.id)).toContain('a');
    mutateSpy.mockClear();

    // Now a drag settles in the others grid → save merges BOTH grids.
    TestBed.runInInjectionContext(() =>
      component.onOtherLayoutChange([{ id: 'b', x: 0, y: 0, cols: 1, rows: 1 }]),
    );

    const items: Array<{ appId: string; isFavorite: boolean }> =
      mutateSpy.mock.calls[0][0].variables.payload.items;
    const ids = items.map((i) => i.appId);
    // No appId appears twice — FAILS if the partition leaks an app into both grids.
    expect(ids.length).toBe(new Set(ids).size);
    // APP_A appears exactly once, tagged favorite (its post-toggle zone).
    const aEntries = items.filter((i) => i.appId === 'a');
    expect(aEntries).toHaveLength(1);
    expect(aEntries[0].isFavorite).toBe(true);
  });

  // NOTE: there is no pointer-drag revert test. A pointer drag mutates only the gridstack DOM,
  // not the `preferences` signal, so there is no optimistic signal state to roll back — a failed
  // pointer save is swallowed and the next load re-reads server truth. Asserting "membership
  // unchanged after a failed drag" would be a tautology (a position drag never changes membership),
  // so it is intentionally omitted. The keyboard-commit revert below IS meaningful (it mutates prefs).
});
