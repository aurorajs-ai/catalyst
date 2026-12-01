/**
 * GraphQL document for the `reportingToggleReportFavoriteReport` mutation.
 *
 * ## Backend contract (verified — SDL 2026-07-01)
 * - Operation:   `reportingToggleReportFavoriteReport` (Mutation)
 * - Auth:        @Auth('reporting.catalog.access')
 * - Variables:   payload: ReportingUpdateReportByIdInput! (uses `id` field for the report id)
 *                constraint: QueryStatementInput (optional)
 * - Returns:     Boolean! — true when the report is now favorited, false when unfavorited.
 *
 * BR-REPORT-FAVORITE / BR-HUB-APP-ACCOUNT-001:
 *   accountId is ALWAYS resolved server-side from the JWT (@CurrentAccount).
 *   The payload must only include `id` (the report id). Never pass accountId from client.
 */
import { gql } from 'graphql-tag';

export const TOGGLE_REPORT_FAVORITE_MUTATION = gql`
  mutation ReportingToggleReportFavorite($payload: ReportingUpdateReportByIdInput!) {
    reportingToggleReportFavoriteReport(payload: $payload)
  }
`;
