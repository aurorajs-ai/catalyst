/**
 * Pure helper functions for HubDashboardComponent.
 * Extracted to enable direct unit testing without Angular TestBed.
 */
import type { HubApp, HubAppPreference } from '@src/src/app/aurora.types';

/**
 * Sorts HubApp records by `sort` ascending, with null values last.
 * Returns a new array — does NOT mutate the input.
 *
 * Sort order:
 *   - Apps with sort = 1 come before sort = 2
 *   - Apps with sort = null come after all apps with explicit values
 *   - Apps with equal/null sort preserve relative insertion order (stable)
 */
/**
 * Merges personal preferences with the full app list and returns a sorted copy.
 *
 * Ordering rules (design decision D9):
 *   1. Favorites group comes before non-favorites group.
 *   2. Within each group: sorted by personal `pivot.sort` ascending (nulls last),
 *      falling back to `sortAppsBySort` (global `HubApp.sort` nulls-last) for
 *      apps whose preference row has sort=null or has no preference row at all.
 *   3. Returns a new array — does NOT mutate the inputs.
 *
 * @param apps        Full list of active HubApp records from the API.
 * @param preferences Personal preference rows for the current account.
 */
export function sortAppsWithPreferences(
  apps: HubApp[],
  preferences: HubAppPreference[],
): HubApp[] {
  const prefMap = new Map<string, HubAppPreference>(
    preferences.map((p) => [p.appId, p]),
  );

  const favorites: HubApp[] = [];
  const rest: HubApp[] = [];

  for (const app of apps) {
    const pref = prefMap.get(app.id);
    if (pref?.isFavorite) {
      favorites.push(app);
    } else {
      rest.push(app);
    }
  }

  const sortWithPersonalFirst = (group: HubApp[]): HubApp[] => {
    // Partition into apps that have a personal sort value vs. those that don't.
    const withPersonal: HubApp[] = [];
    const withoutPersonal: HubApp[] = [];

    for (const app of group) {
      const pref = prefMap.get(app.id);
      if (pref && pref.sort !== null && pref.sort !== undefined) {
        withPersonal.push(app);
      } else {
        withoutPersonal.push(app);
      }
    }

    // Sort personal-order group by pivot.sort ascending.
    const sortedPersonal = [...withPersonal].sort((a, b) => {
      const sa = prefMap.get(a.id)!.sort!;
      const sb = prefMap.get(b.id)!.sort!;
      return sa - sb;
    });

    // Fall back to global HubApp.sort for the rest.
    const sortedFallback = sortAppsBySort(withoutPersonal);

    return [...sortedPersonal, ...sortedFallback];
  };

  return [...sortWithPersonalFirst(favorites), ...sortWithPersonalFirst(rest)];
}

export function sortAppsBySort(apps: HubApp[]): HubApp[] {
  return [...apps].sort((a, b) => {
    const sortA = a.sort;
    const sortB = b.sort;

    const aIsNull = sortA === null || sortA === undefined;
    const bIsNull = sortB === null || sortB === undefined;

    if (aIsNull && bIsNull) return 0;
    if (aIsNull) return 1;
    if (bIsNull) return -1;
    return sortA - sortB;
  });
}
