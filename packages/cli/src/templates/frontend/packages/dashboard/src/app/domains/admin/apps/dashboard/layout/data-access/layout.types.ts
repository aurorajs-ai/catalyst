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
}

export interface DashboardSaveMyLayoutInput {
  name?: string | null;
  items: DashboardSaveLayoutItem[];
}
