import type { DashboardWidgetDef } from '@aurora';

/**
 * Widget category for the catalog tab filter.
 * Extend as new widget categories are introduced.
 */
export const WIDGET_CATEGORY = {
  ALL: 'all',
  KPIS: 'kpis',
  CHARTS: 'charts',
  TABLES: 'tables',
  SYSTEM: 'system',
} as const;

export type WidgetCategory = (typeof WIDGET_CATEGORY)[keyof typeof WIDGET_CATEGORY];

/**
 * Extended widget definition enriched with a catalog category.
 * BCs may set `category` when declaring widgets; defaults to `'system'` if absent.
 */
export interface CatalogWidgetDef extends DashboardWidgetDef {
  /** Category for the catalog tab filter. */
  category?: WidgetCategory;
}

/**
 * Filters the visible widget catalog by category.
 * `'all'` returns the full list unchanged.
 */
export function filterByCategory(
  widgets: CatalogWidgetDef[],
  category: WidgetCategory,
): CatalogWidgetDef[] {
  if (category === WIDGET_CATEGORY.ALL) {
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
