/**
 * GraphQL documents for the `reportingExecuteReportReport` mutation.
 *
 * ## Backend contract (verified — SDL updated 2026-06-30)
 * - Operation:   `reportingExecuteReportReport` (Mutation)
 * - Auth:        @Auth('reporting.report.get')
 * - Payload:     ReportingExecuteReportInput
 *                  { definitionKey: String!, selection: JSON!, params: JSON,
 *                    pagination: JSON, sort: JSON, filters: JSON }
 * - Returns:     ReportingReportResult!
 *                  { columns: [ReportingColumnMeta!]!, rows: JSON!,
 *                    meta: ReportingResultMeta!, tooLarge: Boolean }
 *                  ReportingColumnMeta { key: String!, type: String!, label: String, unit: String }
 *                  ReportingResultMeta  { total: Int, mode: String! }
 *
 * The SDL is now the correct, canonical contract. No id-sentinel workaround needed.
 */
import { gql } from 'graphql-tag';

/**
 * Archived V1 document — used when the backend SDL still had the
 * `ReportingUpdateReportByIdInput` stub (id sentinel + Boolean! return).
 *
 * @deprecated SDL has been updated. Use EXECUTE_REPORT_MUTATION (V2).
 */
export const EXECUTE_REPORT_MUTATION_V1 = gql`
  mutation ReportingExecuteReport($payload: ReportingUpdateReportByIdInput!) {
    reportingExecuteReportReport(payload: $payload) {
      columns {
        key
        label
        type
        unit
      }
      rows
      meta {
        total
        mode
      }
      tooLarge
    }
  }
`;

/**
 * Current document — matches the corrected SDL
 * (`ReportingExecuteReportInput`, `ReportingReportResult`).
 *
 * No id field. definitionKey + selection are the required inputs.
 */
export const EXECUTE_REPORT_MUTATION_V2 = gql`
  mutation ReportingExecuteReport($payload: ReportingExecuteReportInput!) {
    reportingExecuteReportReport(payload: $payload) {
      columns {
        key
        type
        label
        unit
        display
      }
      rows
      meta {
        total
        mode
      }
      tooLarge
    }
  }
`;

/** The active document used by the fetcher. Points to V2 (correct SDL). */
export const EXECUTE_REPORT_MUTATION = EXECUTE_REPORT_MUTATION_V2;
