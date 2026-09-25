/**
 * Pure mapping functions for the reportingGetReportingCatalogReport query.
 *
 * Kept in a dedicated file with NO Angular or Apollo imports so they can be
 * unit-tested in a plain Vitest environment (no JIT compiler, no injection
 * context required).
 *
 * Same pattern as execute-report.mappers.ts.
 */

import type {
  FilterDescriptor,
  ReportDefinition,
  ReportFilterOperator,
  ReportFilterWidget,
  ReportResultMode,
} from '@aurora';

// ---------------------------------------------------------------------------
// Raw GraphQL response shapes (mirror backend ReportingCatalogReport, design D8)
// ---------------------------------------------------------------------------

/**
 * Minimal account shape returned inside `favorites` on a catalog row.
 * The backend returns [{ id: currentAccountId }] when favorited, or [] / null when not.
 */
export interface GqlFavoriteAccount {
  id: string;
}

/**
 * Raw category relation row returned by the catalog query (D4).
 * The backend handler eager-loads the relation; field selection alone is not enough
 * (project gotcha — graphql-fields-vs-sequelize-include).
 */
export interface GqlCatalogCategory {
  id: string;
  name: string;
  color: string;
}

/**
 * Null-safe raw category shape: the backend SDL declares `category` as nullable
 * (no `!`). An operator can soft-delete a category, leaving its reports with
 * `category: null` until they are re-categorized.
 */
export type GqlCatalogCategoryOrNull = GqlCatalogCategory | null | undefined;

/** Raw filter descriptor row, mirrors the backend `ReportingReportFilterDescriptor` (D8). */
export interface GqlCatalogFilterDescriptor {
  id: string;
  label: string;
  widget: string;
  operators: string[];
}

/**
 * Raw row returned by `reportingGetReportingCatalogReport` (design D8 —
 * `ReportingCatalogReport`, a dedicated read-model type, NOT the persisted
 * `ReportingReport`):
 *   id, definitionKey, name, description, category { id name color }, owner,
 *   updateFrequency, isSystem, visibility, lastRunAt, lastRowCount,
 *   favorites ([IamAccount]) — non-empty ⟺ current account has favorited this report,
 *   resultMode, filterDescriptors ([ReportingReportFilterDescriptor]).
 *
 * No `selection` field: execution is by report instance now (design D2), so the
 * catalog no longer needs to carry the stored selection to the wire.
 *
 * `category` is nullable on the wire: the SDL declares it without `!`. An operator
 * may soft-delete a category, leaving a report with `category: null` until it is
 * re-categorized.
 */
export interface GqlCatalogReport {
  id: string;
  definitionKey: string;
  name: string;
  description: string;
  /**
   * Eager-loaded category relation. The handler passes `include` explicitly.
   * Nullable: the SDL does not declare this field as non-null (`!`).
   */
  category: GqlCatalogCategoryOrNull;
  owner: string | null;
  updateFrequency: string | null;
  /** ISO date string of last execution, or null. */
  lastRunAt: string | null;
  /** Row count from last execution, or null. */
  lastRowCount: number | null;
  isSystem: boolean;
  visibility: string;
  /**
   * Per-account favorites pivot: [{ id: currentAccountId }] when favorited, [] or null otherwise.
   * Non-empty array ⟺ current account has favorited this report (backend scopes the catalog
   * to the current account, so favorites will only ever contain the current account or be empty).
   */
  favorites: GqlFavoriteAccount[] | null;
  /** Result mode of the row's cube — drives the viewer's table-mode dispatch (D8). */
  resultMode: ReportResultMode;
  /** Filter descriptors derived from the cube's declared filters, in declaration order (D8). */
  filterDescriptors: GqlCatalogFilterDescriptor[];
}

// ---------------------------------------------------------------------------
// Mapper
// ---------------------------------------------------------------------------

/**
 * Maps an array of raw GraphQL catalog rows to `ReportDefinition[]`.
 *
 * Columns are NOT part of the catalog response — they are derived at runtime
 * from the execution result (the report-viewer constructs them dynamically).
 * `resultMode` and `filterDescriptors`, however, ARE part of the catalog
 * response (design D8) and are copied straight from the wire — no hardcoded
 * default and no re-derivation.
 *
 * Pure function — no DI, no side effects.
 */
export function mapGqlCatalogToReportDefinitions(rows: GqlCatalogReport[]): ReportDefinition[] {
  return rows.map((row) => mapSingleRow(row));
}

/**
 * Returns a Set of report ids that the current account has favorited.
 *
 * A row is favorited when its `favorites` array is non-empty (the backend
 * scopes the catalog to the current account, so `favorites` is either
 * `[{ id: currentAccountId }]` or `[]` / `null`).
 *
 * Pure function — no DI, no side effects.
 */
export function extractFavoriteIds(rows: GqlCatalogReport[]): Set<string> {
  const favoriteIds = new Set<string>();
  for (const row of rows) {
    if (row.favorites != null && row.favorites.length > 0) {
      favoriteIds.add(row.id);
    }
  }
  return favoriteIds;
}

function mapFilterDescriptors(descriptors: GqlCatalogFilterDescriptor[]): FilterDescriptor[] {
  return descriptors.map((descriptor) => ({
    id: descriptor.id,
    label: descriptor.label,
    widget: descriptor.widget as ReportFilterWidget,
    operators: descriptor.operators as ReportFilterOperator[],
  }));
}

function mapSingleRow(row: GqlCatalogReport): ReportDefinition {
  return {
    id: row.id,
    definitionKey: row.definitionKey,
    name: row.name,
    description: row.description,
    // Map the nested relation to ReportCategory (D4: color travels from the wire).
    // category is nullable on the wire — guard against null/undefined so a
    // soft-deleted category does not crash the catalog mapping.
    category: row.category
      ? {
          id: row.category.id,
          name: row.category.name,
          color: row.category.color,
        }
      : undefined,
    owner: row.owner ?? undefined,
    updateFrequency: row.updateFrequency ?? undefined,
    lastRunAt: row.lastRunAt ?? undefined,
    lastRowCount: row.lastRowCount ?? undefined,
    // columns are derived from the execution result at runtime — the catalog
    // wire carries no column metadata (that lives on ReportColumnMeta, only
    // known once a query actually runs).
    columns: [],
    // resultMode + filterDescriptors travel from the wire now (D8) — no
    // hardcoded default, no re-derivation once the report executes. F3 (gate
    // finding): a pass-through, not a `=== 'server' ? 'server' : 'client'` net
    // that would silently normalize a missing/corrupt value to 'client'.
    resultMode: row.resultMode,
    filterDescriptors: mapFilterDescriptors(row.filterDescriptors ?? []),
    // isFavorite: non-empty favorites array means the current account has favorited this report.
    isFavorite: (row.favorites?.length ?? 0) > 0,
  };
}
