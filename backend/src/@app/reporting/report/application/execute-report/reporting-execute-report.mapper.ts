/**
 * Maps the transport wire input (`ReportingExecuteReportInput`, generated GraphQL
 * types) onto the engine's `ExecuteReportInput` in ONE explicit function, shared
 * by both the GraphQL resolver and the REST controller (HR-FLOWS-001).
 *
 * The operator enum -> engine literal conversion is a typed lookup (HR-ACL-001
 * COMPLY: no double-cast escape hatch) — the enum VALUES already equal the
 * engine literals ('eq' | 'gte' | 'within'), but the lookup keeps the mapping
 * explicit and centralizes the one place that would need a new case if the
 * enum and the engine literal ever diverged.
 */
import { ReportingExecuteReportInput, ReportingReportFilterOperatorEnum } from '@api/graphql.js';
import type { ExecuteReportParams, ReportFilterOperator } from '@aurora/modules/index.js';

import type { ExecuteReportInput } from './reporting-execute-report-report.handler.js';

const OPERATOR_ENUM_TO_ENGINE: Record<ReportingReportFilterOperatorEnum, ReportFilterOperator> = {
  [ReportingReportFilterOperatorEnum.eq]: 'eq',
  [ReportingReportFilterOperatorEnum.gte]: 'gte',
  [ReportingReportFilterOperatorEnum.within]: 'within',
};

export function toExecuteReportInput(payload: ReportingExecuteReportInput): ExecuteReportInput {
  const filters: ExecuteReportParams['filters'] = payload.filters?.map((filter) => ({
    id: filter.id,
    operator: OPERATOR_ENUM_TO_ENGINE[filter.operator],
    value: {
      text: filter.value.text ?? undefined,
      number: filter.value.number ?? undefined,
      boolean: filter.value.boolean ?? undefined,
      from: filter.value.from ?? undefined,
      to: filter.value.to ?? undefined,
    },
  }));

  const sort: ExecuteReportParams['sort'] = payload.sort?.map((sortItem) => ({
    id: sortItem.id,
    desc: sortItem.desc,
  }));

  return {
    reportId: payload.reportId,
    filters,
    sort,
    pagination: payload.pagination ?? undefined,
  };
}
