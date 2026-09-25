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
import {
  ReportingExecuteReportInput,
  ReportingReportFilterOperatorEnum,
  ReportingReportFilterValueInput,
} from '@api/graphql.js';
import type {
  ExecuteReportParams,
  ReportFilterOperator,
  ReportFilterValue,
} from '@aurora/modules/index.js';

import type { ExecuteReportInput } from './reporting-execute-report-report.handler.js';

const OPERATOR_ENUM_TO_ENGINE: Record<ReportingReportFilterOperatorEnum, ReportFilterOperator> = {
  [ReportingReportFilterOperatorEnum.eq]: 'eq',
  [ReportingReportFilterOperatorEnum.gte]: 'gte',
  [ReportingReportFilterOperatorEnum.within]: 'within',
};

/**
 * Copies only the value fields the wire payload actually carries (F1 gate finding).
 *
 * The naive `{ text: v.text ?? undefined, number: v.number ?? undefined, … }` shape
 * writes EVERY key regardless of presence — `Object.keys()` on the result is always
 * `['text', 'number', 'boolean', 'from', 'to']`, even though the value is `undefined`.
 * `REPORT_FILTER_OPERATORS.within.assertValue` rejects that as "unexpected: text,
 * number, boolean" because it detects extras via `Object.keys`, not `!== undefined`
 * checks — a `toEqual`-based test hid this (it ignores undefined-valued keys).
 */
function toEngineFilterValue(value: ReportingReportFilterValueInput): ReportFilterValue {
  const result: ReportFilterValue = {};
  if (value.text !== undefined && value.text !== null) result.text = value.text;
  if (value.number !== undefined && value.number !== null) result.number = value.number;
  if (value.boolean !== undefined && value.boolean !== null) result.boolean = value.boolean;
  if (value.from !== undefined && value.from !== null) result.from = value.from;
  if (value.to !== undefined && value.to !== null) result.to = value.to;
  return result;
}

export function toExecuteReportInput(payload: ReportingExecuteReportInput): ExecuteReportInput {
  const filters: ExecuteReportParams['filters'] = payload.filters?.map((filter) => ({
    id: filter.id,
    operator: OPERATOR_ENUM_TO_ENGINE[filter.operator],
    value: toEngineFilterValue(filter.value),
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
