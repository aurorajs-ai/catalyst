import type { Type } from '@angular/core';
import type { WidgetCategory } from './widget-category';

/**
 * Cell span constraints for a dashboard widget.
 * Enforced by the grid facade (`<au-dashboard-grid>`) at render time.
 */
export interface DashboardWidgetSpan {
  minCols: number;
  maxCols: number;
  minRows: number;
  maxRows: number;
  defaultCols: number;
  defaultRows: number;
}

/**
 * Contract that a bounded context publishes to declare a dashboard widget.
 *
 * Design decision D1: flat interface (not abstract base class) so the contract
 * is structural — any object satisfying the shape is a valid widget declaration.
 * Calques `NavItem` field conventions (`translation`, `icon`, optional `permission`).
 */
export interface DashboardWidgetDef {
  /** Namespaced, globally unique. The BC owns its namespace (e.g. `'hub.launcher'`). */
  id: string;
  /** i18n key resolved by Transloco. Same convention as `NavItem.translation`. */
  translation: string;
  /** Lucide icon name, e.g. `'lucideChartBar'`. Provided via the BC icons spread. */
  icon: string;
  /** Optional permission gate. Absent → always visible (NavItem-compatible). */
  permission?: string;
  /**
   * Optional catalog tab classification. The widget catalog groups widgets under
   * KPIs / Gráficas / Tablas / Sistema by this value; absent → treated as `'system'`
   * by the catalog filter, so a widget always appears under at least one tab.
   */
  category?: WidgetCategory;
  /** Lazy component factory — the widget's CONTENT (not the chrome). */
  component: () => Promise<Type<unknown>>;
  /** Cell span constraints enforced by the grid facade. */
  span: DashboardWidgetSpan;
}
