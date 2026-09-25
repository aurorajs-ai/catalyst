/**
 * GraphQL documents for the `reportingExecuteReportReport` mutation.
 *
 * ## Backend contract (design D2/D3 — execution BY REPORT INSTANCE)
 * - Operation:   `reportingExecuteReportReport` (Mutation)
 * - Auth:        @Auth('reporting.report.get')
 * - Payload:     ReportingExecuteReportInput
 *                  { reportId: ID!, filters: [ReportingReportFilterInput!],
 *                    sort: [ReportingReportSortInput!], pagination: ReportingReportPaginationInput }
 *                  `reportId` is the ONLY thing that identifies which cube instance runs — the
 *                  backend loads the stored report row by it and rejects (NotFoundException) any
 *                  row the caller's account would not see in the catalog. A runtime filter
 *                  replaces the stored default with the same id; a non-empty runtime sort
 *                  replaces the stored default sort.
 * - Returns:     ReportingReportResult!
 *                  { columns: [ReportingColumnMeta!]!, rows: JSON!,
 *                    meta: ReportingResultMeta!, tooLarge: Boolean }
 *                  ReportingColumnMeta { key: String!, type: String!, label: String, unit: String,
 *                    display: JSON }
 *                  ReportingResultMeta  { total: Int, mode: String! }
 *
 * Exactly ONE document defines the `ReportingExecuteReport` operation name — a second
 * document reusing that name would corrupt `typescript-operations` codegen (one type
 * per operation name).
 */
import { gql } from 'graphql-tag';

/**
 * Current document — matches `ReportingExecuteReportInput` / `ReportingReportResult`.
 *
 * `reportId` is the only required input; `filters`/`sort`/`pagination` are optional
 * runtime overrides merged by the engine with the report's stored defaults.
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
