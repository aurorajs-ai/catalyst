import type { DashboardWidgetDef, WidgetCategory } from '@aurora';
import { WIDGET_CATEGORY } from '@aurora';

// Re-export the framework taxonomy so catalog consumers have a single import surface
// (the categories a widget can be) alongside the catalog-only filter sentinel below.
export { WIDGET_CATEGORY } from '@aurora';
export type { WidgetCategory } from '@aurora';

/**
 * UI-only filter sentinel for the catalog's "Todos" tab. It is NOT a widget category
 * (a widget is never categorized as "all"); it only means "do not filter by category".
 */
export const CATALOG_ALL = 'all' as const;

/** A catalog tab filter value: any real widget category, or the "all" sentinel. */
export type CatalogFilter = WidgetCategory | typeof CATALOG_ALL;

/**
 * Widget definition as consumed by the catalog. `category` now lives on the framework
 * contract `DashboardWidgetDef`, so this is just an alias kept for readability at call sites.
 */
export type CatalogWidgetDef = DashboardWidgetDef;

/**
 * Filters the visible widget catalog by the active tab.
 * `CATALOG_ALL` returns the full list unchanged; otherwise widgets are matched by
 * `category`, defaulting an uncategorized widget to `'system'`.
 */
export function filterByCategory(
  widgets: CatalogWidgetDef[],
  category: CatalogFilter,
): CatalogWidgetDef[] {
  if (category === CATALOG_ALL) {
    return widgets;
  }

  return widgets.filter((w) => (w.category ?? WIDGET_CATEGORY.SYSTEM) === category);
}

/**
 * Filters the visible widget catalog by a search term (case-insensitive substring
 * match against the widget id; in a real setup you'd resolve the translation first,
 * but the catalog search is cosmetic at this stage).
 */
export function filterBySearch(widgets: CatalogWidgetDef[], search: string): CatalogWidgetDef[] {
  const term = search.trim().toLowerCase();
  if (term === '') {
    return widgets;
  }

  return widgets.filter((w) => w.id.toLowerCase().includes(term));
}
