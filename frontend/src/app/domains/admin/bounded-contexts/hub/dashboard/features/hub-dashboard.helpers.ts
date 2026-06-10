/**
 * Pure helper functions for HubDashboardComponent.
 * Extracted to enable direct unit testing without Angular TestBed.
 */
import type { HubApp } from '@src/src/app/aurora.types';

/**
 * Sorts HubApp records by `sort` ascending, with null values last.
 * Returns a new array — does NOT mutate the input.
 *
 * Sort order:
 *   - Apps with sort = 1 come before sort = 2
 *   - Apps with sort = null come after all apps with explicit values
 *   - Apps with equal/null sort preserve relative insertion order (stable)
 */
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
