/**
 * GraphQL documents for the `reportingGetReportingCatalogReport` query.
 *
 * ## Backend contract (design D8 — harden-report-engine-extension-points)
 * - Operation:   `reportingGetReportingCatalogReport` (Query)
 * - Auth:        @Auth('reporting.catalog.access')
 * - Variables:   query: QueryStatementInput, constraint: QueryStatementInput
 * - Returns:     [ReportingCatalogReport]! (dedicated read-model type, NOT
 *   ReportingReport — no `selection`; adds `resultMode` and `filterDescriptors`)
 *
 * Fields selected cover all metadata needed for the catalog card AND what the
 * viewer needs to dispatch mode + render the filter bar without re-deriving
 * anything at runtime:
 *   id, definitionKey, name, description, category { id name color },
 *   owner, updateFrequency, lastRunAt, lastRowCount, isSystem, visibility,
 *   resultMode, filterDescriptors { id label widget operators }.
 *
 * `category` is a relation (ReportingReportCategory), NOT a scalar string (D4).
 * The backend catalog handler eager-loads the relation via the Aurora Query DSL
 * `relations` node so the subfields are always present. GraphQL field selection
 * alone does NOT trigger eager-load (project gotcha) — the handler owns that
 * responsibility.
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
      lastRunAt
      lastRowCount
      isSystem
      visibility
      favorites {
        id
      }
      resultMode
      filterDescriptors {
        id
        label
        widget
        operators
      }
    }
  }
`;
