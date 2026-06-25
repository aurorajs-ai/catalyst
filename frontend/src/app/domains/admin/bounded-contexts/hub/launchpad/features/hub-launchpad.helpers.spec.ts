/**
 * TDD spec for hub-launchpad.helpers.ts + hub-launchpad-keyboard.helpers.ts pure functions.
 *
 * Two-independent-grids model (final architecture):
 * - groupApps — split favorites / others.
 * - placeAppsFromPreferences — one group's apps → grid items, stored (x, y) + flow fallback.
 * - buildSaveMyLaunchpadLayoutPayload — merge BOTH grids' live layouts into one payload,
 *   favorites isFavorite:true + others isFavorite:false, carrying (x, y); round-trips order.
 * - keyboard state machine — reorder WITHIN one grid, no zone crossing.
 *
 * Every assertion is written so it FAILS if the corresponding logic is absent or inverted.
 */
import type { HubApp, HubAppPreference } from '@src/src/app/aurora.types';
import type { DashboardGridItemGeometry } from '../../../../../../../@aurora/modules/dashboard/components';
import {
  buildSaveMyLaunchpadLayoutPayload,
  groupApps,
  placeAppsFromPreferences,
} from './hub-launchpad.helpers';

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

// ── groupApps — split favorites / others ──────────────────────────────────────

describe('groupApps — split favorites vs others', () => {
  it('places apps whose preference row has isFavorite=true in the favorites group', () => {
    const appA = makeApp({ id: 'a' });
    const appB = makeApp({ id: 'b' });
    const prefs = [makePreference({ appId: 'a', isFavorite: true })];

    const { favorites, others } = groupApps([appA, appB], prefs);

    expect(favorites.map((a) => a.id)).toContain('a');
    expect(others.map((a) => a.id)).not.toContain('a');
  });

  it('places apps with no preference or isFavorite=false in the others group', () => {
    const appA = makeApp({ id: 'a' });
    const appB = makeApp({ id: 'b' });

    const { favorites, others } = groupApps([appA, appB], []);

    expect(favorites).toHaveLength(0);
    expect(others.map((a) => a.id)).toEqual(['a', 'b']);
  });

  it('does not mutate the input arrays', () => {
    const apps = [makeApp({ id: 'a' }), makeApp({ id: 'b' })];
    const prefs = [makePreference({ appId: 'a', isFavorite: true })];
    const original = apps.map((a) => a.id);

    groupApps(apps, prefs);

    expect(apps.map((a) => a.id)).toEqual(original);
  });
});

// ── placeAppsFromPreferences — one group's apps → grid items ───────────────────

describe('placeAppsFromPreferences — stored position + flow fallback', () => {
  it('uses the stored (x, y) when the preference has a numeric position', () => {
    const appA = makeApp({ id: 'a' });
    const prefs = [makePreference({ appId: 'a', isFavorite: true, x: 2, y: 0 })];

    const result = placeAppsFromPreferences([appA], prefs, 'favorites');

    expect(result.find((i) => i.id === 'a')).toMatchObject({ x: 2, y: 0 });
  });

  it('preserves the stored y for a 2D others tile (not forced to 0)', () => {
    const appB = makeApp({ id: 'b' });
    const prefs = [makePreference({ appId: 'b', isFavorite: false, x: 1, y: 3 })];

    const result = placeAppsFromPreferences([appB], prefs, 'others');

    // FAILS if the helper flattens others to y=0 instead of honoring the stored row.
    expect(result.find((i) => i.id === 'b')).toMatchObject({ x: 1, y: 3 });
  });

  it('flow-places a tile with null position at the next sequential x on row 0', () => {
    const appA = makeApp({ id: 'a' });
    const appB = makeApp({ id: 'b' });
    const prefs = [
      makePreference({ appId: 'a', isFavorite: true, x: null, y: null }),
      makePreference({ appId: 'b', isFavorite: true, x: null, y: null }),
    ];

    const result = placeAppsFromPreferences([appA, appB], prefs, 'favorites');

    const itemA = result.find((i) => i.id === 'a')!;
    const itemB = result.find((i) => i.id === 'b')!;
    expect(itemA.y).toBe(0);
    expect(itemB.y).toBe(0);
    // Sequential x, a before b — FAILS if both land on the same x (collision).
    expect(itemA.x).toBeLessThan(itemB.x);
  });

  it('flow-places after the highest stored x so a fallback tile does not collide with a placed one', () => {
    const placed = makeApp({ id: 'placed' });
    const fresh = makeApp({ id: 'fresh' });
    const prefs = [
      makePreference({ appId: 'placed', isFavorite: true, x: 5, y: 0 }),
      makePreference({ appId: 'fresh', isFavorite: true, x: null, y: null }),
    ];

    const result = placeAppsFromPreferences([placed, fresh], prefs, 'favorites');

    const freshItem = result.find((i) => i.id === 'fresh')!;
    // Highest placed x is 5 → the fallback must land at x=6, never on top of x=5.
    expect(freshItem.x).toBe(6);
  });

  it('treats an app with no preference row as a flow-placed tile', () => {
    const appA = makeApp({ id: 'a' });

    const result = placeAppsFromPreferences([appA], [], 'others');

    const item = result.find((i) => i.id === 'a')!;
    expect(item.x).toBe(0);
    expect(item.y).toBe(0);
  });

  it('gives every tile cols=1, rows=1, and the fixed 1×1 span', () => {
    const appA = makeApp({ id: 'a' });
    const result = placeAppsFromPreferences([appA], [], 'others');

    expect(result[0]).toMatchObject({ cols: 1, rows: 1 });
    expect(result[0].span).toMatchObject({ minCols: 1, maxCols: 1, minRows: 1, maxRows: 1 });
  });
});

// ── buildSaveMyLaunchpadLayoutPayload — merge both grids ───────────────────────

describe('buildSaveMyLaunchpadLayoutPayload — merges both grids with correct isFavorite', () => {
  it('tags every dock tile isFavorite=true and every others tile isFavorite=false', () => {
    const dock: DashboardGridItemGeometry[] = [{ id: 'fav', x: 0, y: 0, cols: 1, rows: 1 }];
    const others: DashboardGridItemGeometry[] = [{ id: 'oth', x: 0, y: 0, cols: 1, rows: 1 }];

    const payload = buildSaveMyLaunchpadLayoutPayload(dock, others);

    expect(payload.find((i) => i.appId === 'fav')?.isFavorite).toBe(true);
    expect(payload.find((i) => i.appId === 'oth')?.isFavorite).toBe(false);
    // Inversion guard — FAILS if the isFavorite tags are swapped.
    expect(payload.find((i) => i.appId === 'fav')?.isFavorite).not.toBe(false);
    expect(payload.find((i) => i.appId === 'oth')?.isFavorite).not.toBe(true);
  });

  it('includes BOTH groups — the payload length is dock + others', () => {
    const dock: DashboardGridItemGeometry[] = [
      { id: 'f1', x: 0, y: 0, cols: 1, rows: 1 },
      { id: 'f2', x: 1, y: 0, cols: 1, rows: 1 },
    ];
    const others: DashboardGridItemGeometry[] = [{ id: 'o1', x: 0, y: 0, cols: 1, rows: 1 }];

    const payload = buildSaveMyLaunchpadLayoutPayload(dock, others);

    expect(payload).toHaveLength(3);
    expect(payload.map((i) => i.appId).sort()).toEqual(['f1', 'f2', 'o1']);
  });

  it('round-trips each tile’s exact (x, y) from the live engine layout', () => {
    const dock: DashboardGridItemGeometry[] = [{ id: 'fav', x: 3, y: 0, cols: 1, rows: 1 }];
    const others: DashboardGridItemGeometry[] = [{ id: 'oth', x: 2, y: 4, cols: 1, rows: 1 }];

    const payload = buildSaveMyLaunchpadLayoutPayload(dock, others);

    expect(payload.find((i) => i.appId === 'fav')).toMatchObject({ x: 3, y: 0 });
    expect(payload.find((i) => i.appId === 'oth')).toMatchObject({ x: 2, y: 4 });
  });

  it('preserves dock left-to-right order so a reorder round-trips', () => {
    // Dock dragged into order c, a, b → x = 0, 1, 2. The payload must carry that order/x.
    const dock: DashboardGridItemGeometry[] = [
      { id: 'c', x: 0, y: 0, cols: 1, rows: 1 },
      { id: 'a', x: 1, y: 0, cols: 1, rows: 1 },
      { id: 'b', x: 2, y: 0, cols: 1, rows: 1 },
    ];

    const payload = buildSaveMyLaunchpadLayoutPayload(dock, []);

    expect(payload.find((i) => i.appId === 'c')?.x).toBe(0);
    expect(payload.find((i) => i.appId === 'a')?.x).toBe(1);
    expect(payload.find((i) => i.appId === 'b')?.x).toBe(2);
  });

  it('returns an empty array when both grids are empty', () => {
    expect(buildSaveMyLaunchpadLayoutPayload([], [])).toEqual([]);
  });
});

// ── Keyboard helpers — move/cancel/commit state machine (within one grid) ──────

import {
  applyKeyboardMove,
  type KeyboardMoveState,
  resolveKeyboardMoveIntent,
} from './hub-launchpad-keyboard.helpers';

describe('resolveKeyboardMoveIntent — maps keyboard events to intents', () => {
  it('Enter on an idle grip returns "grab"', () => {
    expect(resolveKeyboardMoveIntent('Enter', 'idle')).toBe('grab');
  });

  it('Space on an idle grip returns "grab"', () => {
    expect(resolveKeyboardMoveIntent(' ', 'idle')).toBe('grab');
  });

  it('Enter on a grabbed grip returns "commit"', () => {
    expect(resolveKeyboardMoveIntent('Enter', 'grabbed')).toBe('commit');
  });

  it('Space on a grabbed grip returns "commit"', () => {
    expect(resolveKeyboardMoveIntent(' ', 'grabbed')).toBe('commit');
  });

  it('Escape on a grabbed grip returns "cancel"', () => {
    expect(resolveKeyboardMoveIntent('Escape', 'grabbed')).toBe('cancel');
  });

  it('arrow keys on a grabbed grip return the matching directional intent', () => {
    expect(resolveKeyboardMoveIntent('ArrowRight', 'grabbed')).toBe('move-right');
    expect(resolveKeyboardMoveIntent('ArrowLeft', 'grabbed')).toBe('move-left');
    expect(resolveKeyboardMoveIntent('ArrowUp', 'grabbed')).toBe('move-up');
    expect(resolveKeyboardMoveIntent('ArrowDown', 'grabbed')).toBe('move-down');
  });

  it('returns null for unhandled keys in any state', () => {
    expect(resolveKeyboardMoveIntent('Tab', 'idle')).toBeNull();
    expect(resolveKeyboardMoveIntent('Tab', 'grabbed')).toBeNull();
  });
});

describe('applyKeyboardMove — pure state transitions within one grid', () => {
  const makeState = (overrides: Partial<KeyboardMoveState>): KeyboardMoveState => ({
    appId: 'app-1',
    x: 2,
    y: 1,
    originX: 2,
    originY: 1,
    cols: 4,
    singleRow: false,
    ...overrides,
  });

  it('move-right increments x by 1, capped at cols-1', () => {
    expect(applyKeyboardMove(makeState({ x: 2, cols: 4 }), 'move-right').x).toBe(3);
  });

  it('move-right at the last column does not exceed cols-1', () => {
    expect(applyKeyboardMove(makeState({ x: 3, cols: 4 }), 'move-right').x).toBe(3);
  });

  it('move-left decrements x by 1, floored at 0', () => {
    expect(applyKeyboardMove(makeState({ x: 2, cols: 4 }), 'move-left').x).toBe(1);
  });

  it('move-left at x=0 stays at x=0', () => {
    expect(applyKeyboardMove(makeState({ x: 0, cols: 4 }), 'move-left').x).toBe(0);
  });

  it('move-down increments y by 1 in a 2D grid', () => {
    expect(applyKeyboardMove(makeState({ y: 2, singleRow: false }), 'move-down').y).toBe(3);
  });

  it('move-up decrements y by 1, floored at 0', () => {
    expect(applyKeyboardMove(makeState({ y: 2, singleRow: false }), 'move-up').y).toBe(1);
  });

  it('move-up at y=0 stays at y=0', () => {
    expect(applyKeyboardMove(makeState({ y: 0, singleRow: false }), 'move-up').y).toBe(0);
  });

  it('in a single-row dock, move-down is a no-op (y pinned to 0)', () => {
    // FAILS if the dock lets a tile leave row 0 vertically.
    const next = applyKeyboardMove(makeState({ y: 0, singleRow: true }), 'move-down');
    expect(next.y).toBe(0);
  });

  it('in a single-row dock, move-up is a no-op (y pinned to 0)', () => {
    const next = applyKeyboardMove(makeState({ y: 0, singleRow: true }), 'move-up');
    expect(next.y).toBe(0);
  });

  it('in a single-row dock, horizontal moves still work', () => {
    expect(applyKeyboardMove(makeState({ x: 0, cols: 3, singleRow: true }), 'move-right').x).toBe(
      1,
    );
  });

  it('does not mutate the input state', () => {
    const state = makeState({ x: 2, y: 1 });
    applyKeyboardMove(state, 'move-right');
    expect(state.x).toBe(2);
    expect(state.y).toBe(1);
  });
});
