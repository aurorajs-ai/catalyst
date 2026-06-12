import type { NavItem, NavSubItem } from './types';

/**
 * Pure function: maps a nav item array + session permission state → visible items.
 *
 * Implements the D5 semantics from the design:
 *
 * ```
 * groupVisible(group) =
 *   hasPermission(group.permission ?? ALWAYS) AND visibleChildren(group).length > 0
 * ```
 *
 * Rules applied in order:
 *  1. If `permissionsLoaded` is `false`, items WITH a `permission` are hidden (readiness gate).
 *     Items WITHOUT a `permission` are always visible regardless of readiness.
 *  2. For leaf items (no `items` children): visible iff no `permission` is declared OR the
 *     declared permission is in the session set.
 *  3. For group items (has `items` children):
 *     a. The group's own `permission` must be held (or absent).
 *     b. At least one child must survive its own permission filter.
 *     c. The returned group carries only the surviving children (not the full list).
 *
 * This function is composable: pass any `NavItem[]` (nav data for any section) and it
 * returns the filtered copy. The original array is never mutated.
 *
 * @param items - The full nav item list (translated or raw — content is not inspected).
 * @param sessionPermissions - The flat permission strings the session holds.
 * @param permissionsLoaded - Whether the permission load has settled. Pass `false` to
 *   suppress all permission-dependent items during the async post-login window.
 * @returns A new array containing only the items the session is permitted to see, with
 *   group children already filtered to the permitted subset.
 *
 * @example
 * ```typescript
 * // Inside a computed() in the sidebar component:
 * const visibleNav = computed(() =>
 *   filterNavItems(
 *     translatedNavItems,
 *     currentAccount.permissions(),
 *     currentAccount.permissionsLoaded(),
 *   )
 * );
 * ```
 */
export function filterNavItems(
  items: NavItem[],
  sessionPermissions: readonly string[],
  permissionsLoaded: boolean,
): NavItem[] {
  return items.reduce<NavItem[]>((visible, item) => {
    const filtered = filterSingleItem(item, sessionPermissions, permissionsLoaded);
    if (filtered !== null) {
      visible.push(filtered);
    }
    return visible;
  }, []);
}

/**
 * Determines whether a single `NavItem` should be visible and returns a (possibly
 * trimmed) copy, or `null` if it should be hidden.
 *
 * Internal — exported only for testing; prefer `filterNavItems` in production code.
 */
function filterSingleItem(
  item: NavItem,
  sessionPermissions: readonly string[],
  permissionsLoaded: boolean,
): NavItem | null {
  // Items without a permission are always visible — backwards compatible.
  const isPermissionGated = item.permission !== undefined;

  if (isPermissionGated) {
    // Readiness gate: hide tagged items until the permission load has settled.
    if (!permissionsLoaded) return null;

    // Check the item's own permission.
    if (!sessionPermissions.includes(item.permission!)) return null;
  }

  // If this is a group (has children), filter the children and enforce the "non-empty" rule.
  if (item.items !== undefined) {
    const visibleChildren = filterSubItems(item.items, sessionPermissions, permissionsLoaded);

    // A group with zero visible children is hidden even when the group permission is held.
    if (isPermissionGated && visibleChildren.length === 0) return null;

    return { ...item, items: visibleChildren };
  }

  return item;
}

/**
 * Filters a `NavSubItem[]` with the same permission + readiness rules.
 * Sub-items follow the same logic as top-level items (no permission = always visible).
 */
function filterSubItems(
  items: NavSubItem[],
  sessionPermissions: readonly string[],
  permissionsLoaded: boolean,
): NavSubItem[] {
  return items.reduce<NavSubItem[]>((visible, subItem) => {
    const isPermissionGated = subItem.permission !== undefined;

    if (isPermissionGated) {
      if (!permissionsLoaded) return visible;
      if (!sessionPermissions.includes(subItem.permission!)) return visible;
    }

    // Recurse into nested sub-items if present.
    if (subItem.items !== undefined) {
      const visibleChildren = filterSubItems(subItem.items, sessionPermissions, permissionsLoaded);
      if (isPermissionGated && visibleChildren.length === 0) return visible;
      visible.push({ ...subItem, items: visibleChildren });
    } else {
      visible.push(subItem);
    }

    return visible;
  }, []);
}
