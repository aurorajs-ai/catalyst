/**
 * GraphQL documents for the `reportingGetReportingCatalogReport` query.
 *
 * ## Backend contract (verified — SDL 2026-06-30)
 * - Operation:   `reportingGetReportingCatalogReport` (Query)
 * - Auth:        @Auth('reporting.report.get')
 * - Variables:   query: QueryStatement, constraint: QueryStatement
 * - Returns:     [ReportingReport]!
 *
 * Fields selected cover all metadata needed for the catalog card:
 *   id, definitionKey, name, description, category, owner, updateFrequency,
 *   selection, lastRunAt, lastRowCount, isSystem, visibility.
 *
 * Fields NOT selected (irrelevant for card display):
 *   accountId, tenantId — internal partitioning keys, not shown in UI.
 */
import { gql } from 'graphql-tag';

export const GET_REPORT_CATALOG_QUERY = gql`
  query ReportingGetCatalog($query: QueryStatement, $constraint: QueryStatement) {
    reportingGetReportingCatalogReport(query: $query, constraint: $constraint) {
      id
      definitionKey
      name
      description
      category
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
