/**
 * GraphQL documents for the `reportingGetReportingCatalogReport` query.
 *
 * ## Backend contract (Phase 3 — SDL 2026-07-01)
 * - Operation:   `reportingGetReportingCatalogReport` (Query)
 * - Auth:        @Auth('reporting.report.get')
 * - Variables:   query: QueryStatementInput, constraint: QueryStatementInput
 * - Returns:     [ReportingReport]!
 *
 * Fields selected cover all metadata needed for the catalog card:
 *   id, definitionKey, name, description, category { id name color },
 *   owner, updateFrequency, selection, lastRunAt, lastRowCount, isSystem, visibility.
 *
 * `category` is now a relation (ReportingReportCategory), NOT a scalar string (D4).
 * The backend catalog handler eager-loads the relation via Sequelize `include` so
 * the subfields are always present. GraphQL field selection alone does NOT trigger
 * eager-load (project gotcha) — the handler owns that responsibility.
 *
 * Fields NOT selected (irrelevant for card display):
 *   accountId, tenantId — internal partitioning keys, not shown in UI.
 */
import { gql } from 'graphql-tag';

export const GET_REPORT_CATALOG_QUERY = gql`
  query ReportingGetCatalog($query: QueryStatementInput, $constraint: QueryStatementInput) {
    reportingGetReportingCatalogReport(query: $query, constraint: $constraint) {
      id
      definitionKey
      name
      description
      category {
        id
        name
        color
      }
      owner
      updateFrequency
      selection
      lastRunAt
      lastRowCount
      isSystem
      visibility
      favorites {
        id
      }
    }
  }
`;
