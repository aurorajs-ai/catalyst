/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import {
  ReportingCreateReportInput,
  ReportingUpdateReportByIdInput,
  ReportingUpdateReportsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ReportingReport — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ReportingCreateReportPayload = ReportingCreateReportInput & {
  accountId?: string;
  visibility?: string;
  lastRunAt?: string;
  lastRowCount?: number;
};

export type ReportingUpdateReportByIdPayload = ReportingUpdateReportByIdInput & {
  accountId?: string;
  visibility?: string;
  lastRunAt?: string;
  lastRowCount?: number;
};

export type ReportingUpdateReportsPayload = ReportingUpdateReportsInput & {
  accountId?: string;
  visibility?: string;
  lastRunAt?: string;
  lastRowCount?: number;
};
