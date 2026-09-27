/**
 * Local types for the dashboard layout data-access layer.
 *
 * These mirror the backend `DashboardLayout` + `DashboardLayoutItem` aggregates
 * (Slice 3, backend). They are kept local until `aurora.types.ts` is regenerated
 * after the next `pnpm graphql:types` run.
 */

export interface DashboardLayoutItem {
  __typename?: 'DashboardLayoutItem';
  id: string;
  layoutId: string;
  widgetId: string;
  x: number;
  y: number;
  cols: number;
  rows: number;
  sort?: number | null;
  /**
   * Opaque, widget-owned, per-instance configuration (design D1/D2). The dashboard never reads,
   * validates or migrates this value — it stores and returns it exactly as sent. `null`/`undefined`
   * means the instance has no configuration (a widget with no config contract, or one not yet set).
   */
  config?: unknown;
}

export interface DashboardLayout {
  __typename?: 'DashboardLayout';
  id: string;
  accountId?: string | null;
  roleId?: string | null;
  name?: string | null;
  items?: DashboardLayoutItem[] | null;
}

/** Payload sent to `save-my-layout`: one entry per placed widget. */
export interface DashboardSaveLayoutItem {
  id?: string | null;
  widgetId: string;
  x: number;
  y: number;
  cols: number;
  rows: number;
  sort?: number | null;
  /**
   * Opaque, widget-owned, per-instance configuration (design D1/D2). Always sent explicitly —
   * `null` for an item with no configuration — so the backend persists exactly what is on screen.
   */
  config: unknown;
}

export interface DashboardSaveMyLayoutInput {
  name?: string | null;
  items: DashboardSaveLayoutItem[];
}
