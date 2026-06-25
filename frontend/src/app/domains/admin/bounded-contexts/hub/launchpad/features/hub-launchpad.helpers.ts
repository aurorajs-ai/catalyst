/**
 * Pure helper functions for HubLaunchpadComponent — two-independent-grids model.
 *
 * Final architecture (two grids, no cross-grid drag):
 * - groupApps: split the app list into favorites / others by preference.
 * - placeAppsFromPreferences: map a group's apps to DashboardGridItem[] using stored (x, y),
 *   with a flow fallback (sequential x) when a tile has never been placed.
 * - buildSaveMyLaunchpadLayoutPayload: merge BOTH grids' live layouts into ONE save payload,
 *   tagging favorites isFavorite:true and others isFavorite:false, carrying each tile's (x, y).
 *
 * Persistence model:
 * - Favorites live in the single-row dock: y = 0, x = left-to-right order.
 * - Others live in the 2D grid: free (x, y), float:false (gravity, no gaps above a tile).
 * - null stored position = never placed → flow fallback within the group.
 *
 * All functions are side-effect-free and fully unit-testable without Angular or the DOM.
 */
import type {
  HubApp,
  HubAppPreference,
  HubSaveMyLaunchpadLayoutItemInput,
} from '@src/src/app/aurora.types';
import type {
  DashboardGridItem,
  DashboardGridItemGeometry,
} from '../../../../../../../@aurora/modules/dashboard/components';

/** Which grid a group of apps belongs to. */
export type LaunchpadGroup = 'favorites' | 'others';

// ── Fixed span for all launchpad tiles — 1×1, all constraints equal (no resize) ──
const TILE_SPAN: DashboardGridItem['span'] = {
  minCols: 1,
  maxCols: 1,
  minRows: 1,
  maxRows: 1,
  defaultCols: 1,
  defaultRows: 1,
};

// ── groupApps — split favorites / others ──────────────────────────────────────

export interface LaunchpadGroups {
  favorites: HubApp[];
  others: HubApp[];
}

/**
 * Splits the app list into two groups based on the account's preference rows.
 * An app without a preference row, or with isFavorite=false, lands in others.
 * Does NOT sort within groups — use placeAppsFromPreferences for ordered placement.
 * Does NOT mutate the input arrays.
 */
export function groupApps(apps: HubApp[], preferences: HubAppPreference[]): LaunchpadGroups {
  const prefMap = new Map<string, HubAppPreference>(preferences.map((p) => [p.appId, p]));

  const favorites: HubApp[] = [];
  const others: HubApp[] = [];

  for (const app of apps) {
    const pref = prefMap.get(app.id);
    if (pref?.isFavorite === true) {
      favorites.push(app);
    } else {
      others.push(app);
    }
  }

  return { favorites, others };
}

// ── placeAppsFromPreferences — one group's apps → grid items ───────────────────

/**
 * Maps ONE group's apps to `DashboardGridItem[]` for its grid, honoring stored `(x, y)`.
 *
 * Placement:
 * - A tile with a stored numeric `(x, y)` uses that exact position (the engine then packs:
 *   the dock keeps y=0, the 2D apps grid gravity-packs upward, no gaps).
 * - A tile with a null/absent position is FLOW-PLACED at the next sequential `x` after the
 *   highest placed `x` in its group, on row 0 — appended at the end in stable input order.
 *
 * For the `favorites` group every tile is on row 0 (the dock is a single row). For the
 * `others` group the stored `y` is preserved (2D grid); flow-placed others also start at y=0
 * and the engine's gravity reflows them.
 *
 * All tiles get cols=1, rows=1, and the fixed 1×1 span.
 *
 * @param apps        The group's apps (already split by `groupApps`).
 * @param preferences Full preference list for the account.
 * @param group       Which grid this is (kept for symmetry / future divergence; both place 1×1).
 */
export function placeAppsFromPreferences(
  apps: HubApp[],
  preferences: HubAppPreference[],
  group: LaunchpadGroup,
): DashboardGridItem[] {
  const prefMap = new Map<string, HubAppPreference>(preferences.map((p) => [p.appId, p]));

  // First pass: find the highest stored x among placed tiles in this group, so flow-placed
  // tiles append after them without colliding.
  let maxPlacedX = -1;
  for (const app of apps) {
    const pref = prefMap.get(app.id);
    if (pref?.x != null) {
      maxPlacedX = Math.max(maxPlacedX, pref.x);
    }
  }

  let flowX = maxPlacedX + 1;
  const result: DashboardGridItem[] = [];

  for (const app of apps) {
    const pref = prefMap.get(app.id);
    const hasX = pref?.x != null;
    const hasY = pref?.y != null;

    if (hasX && hasY) {
      result.push({ id: app.id, x: pref!.x!, y: pref!.y!, cols: 1, rows: 1, span: TILE_SPAN });
    } else {
      // Flow fallback: append at the next free x on row 0; the engine reflows from there.
      result.push({ id: app.id, x: flowX++, y: 0, cols: 1, rows: 1, span: TILE_SPAN });
    }
  }

  // `group` is part of the contract so callers are explicit about which grid they place;
  // placement is identical (1×1) today, divergence (e.g. dock x-only) stays in the engine.
  void group;

  return result;
}

// ── buildSaveMyLaunchpadLayoutPayload — merge both grids → one payload ──────────

/**
 * Builds the `items` array for the `hubSaveMyLaunchpadLayout` mutation from BOTH grids'
 * live layouts.
 *
 * Every favorites-grid tile is tagged `isFavorite: true`; every others-grid tile
 * `isFavorite: false`. Each tile carries its exact live `(x, y)` so the layout round-trips:
 * favorites → dock order (x, y=0), others → 2D position (x, y).
 *
 * Pure function — no DOM, no Angular, fully unit-testable.
 *
 * @param dockGeometry   The favorites dock's settled layout (live engine read).
 * @param othersGeometry The all-apps grid's settled layout (live engine read).
 */
export function buildSaveMyLaunchpadLayoutPayload(
  dockGeometry: readonly DashboardGridItemGeometry[],
  othersGeometry: readonly DashboardGridItemGeometry[],
): HubSaveMyLaunchpadLayoutItemInput[] {
  const favorites = dockGeometry.map((item) => ({
    appId: item.id,
    isFavorite: true,
    x: item.x,
    y: item.y,
  }));

  const others = othersGeometry.map((item) => ({
    appId: item.id,
    isFavorite: false,
    x: item.x,
    y: item.y,
  }));

  return [...favorites, ...others];
}
