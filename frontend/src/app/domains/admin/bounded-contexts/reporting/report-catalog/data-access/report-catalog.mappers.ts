/**
 * Pure mapping functions for the reportingGetReportingCatalogReport query.
 *
 * Kept in a dedicated file with NO Angular or Apollo imports so they can be
 * unit-tested in a plain Vitest environment (no JIT compiler, no injection
 * context required).
 *
 * Same pattern as execute-report.mappers.ts.
 */

import type { ReportDefinition } from '@aurora';

// ---------------------------------------------------------------------------
// Raw GraphQL response shapes (mirror backend ReportingReport)
// ---------------------------------------------------------------------------

/**
 * Raw row returned by `reportingGetReportingCatalogReport`.
 *
 * Backend SDL (verified 2026-06-30):
 *   id, definitionKey, name, description, category, owner, updateFrequency,
 *   selection (JSON), isSystem, accountId, visibility, tenantId,
 *   lastRunAt, lastRowCount
 */
export interface GqlCatalogReport {
  id: string;
  definitionKey: string;
  name: string;
  description: string;
  category: string;
  owner: string | null;
  updateFrequency: string | null;
  /** JSON blob: { dimensions: string[]; measures: string[] } | null */
  selection: { dimensions: string[]; measures: string[] } | null;
  /** ISO date string of last execution, or null. */
  lastRunAt: string | null;
  /** Row count from last execution, or null. */
  lastRowCount: number | null;
  isSystem: boolean;
  visibility: string;
}

// ---------------------------------------------------------------------------
// Mapper
// ---------------------------------------------------------------------------

/**
 * Maps an array of raw GraphQL catalog rows to `ReportDefinition[]`.
 *
 * Columns, filterDescriptors, and resultMode are NOT part of the catalog
 * response — they are derived at runtime from the execution result (the
 * report-viewer constructs them dynamically). The mapper sets safe defaults
 * so the frontend type contract is satisfied.
 *
 * Pure function — no DI, no side effects.
 */
export function mapGqlCatalogToReportDefinitions(rows: GqlCatalogReport[]): ReportDefinition[] {
  return rows.map((row) => mapSingleRow(row));
}

function mapSingleRow(row: GqlCatalogReport): ReportDefinition {
  return {
    id: row.id,
    definitionKey: row.definitionKey,
    name: row.name,
    description: row.description,
    category: row.category,
    owner: row.owner ?? undefined,
    updateFrequency: row.updateFrequency ?? undefined,
    lastRunAt: row.lastRunAt ?? undefined,
    lastRowCount: row.lastRowCount ?? undefined,
    selection: row.selection ?? undefined,
    // columns and filterDescriptors are derived from the execution result at runtime.
    // We leave them as the required empty defaults to satisfy ReportDefinition.
    columns: [],
    // resultMode is similarly unknown until execution; default to 'client'.
    resultMode: 'client',
  };
}
