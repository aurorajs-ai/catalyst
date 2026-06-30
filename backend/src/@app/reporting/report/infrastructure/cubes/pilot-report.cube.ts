/**
 * Pilot report cube — exercises the full Phase-1+3 pipeline end-to-end.
 *
 * Key: 'reporting.pilot'
 * Dimensions: category (from reporting_report), month (truncated from created_at)
 * Measures:   total_reports (COUNT(*))
 * Joins:      LEFT JOIN iam_account (exercises D1-bis cross-BC SQL join)
 * Mode:       client (simpler gate for the pilot)
 *
 * D1-bis: This cube deliberately joins reporting_report with iam_account
 * (a different bounded context's table). This is an intentional, documented
 * relaxation of data-isolation for read-only aggregation — see design.md D1-bis.
 * It is NOT a violation of HR-BRIDGES-001 (which governs TypeScript imports, not SQL joins).
 * No @app cross-BC TypeScript imports are made here.
 *
 * tenantColumns: Every table referenced must declare its tenant column so the
 * engine's scoper (D3) can inject the tenant predicate. For the pilot:
 *   - reporting_report: scalar tenant_id (uuid FK)
 *   - iam_account:      nullable (system reports have null tenant_id, visible to all)
 *
 * HR-PORTS-001 COMPLY: no imports from any other @app BC.
 * HR-BRIDGES-001 COMPLY: no cross-@app TypeScript imports; cube registered via DI.
 */
import type { ReportCube } from '@aurora/report-engine';

export const pilotReportCube: ReportCube = {
  key: 'reporting.pilot',
  resultMode: 'client',

  // Primary (fact) table
  primaryTableAlias: 'rr',
  primaryTableSql: 'reporting_report rr',

  dimensions: [
    {
      key: 'category',
      expression: 'rr.category',
      tableAlias: 'rr',
    },
    {
      key: 'month',
      expression: "date_trunc('month', rr.created_at)",
      tableAlias: 'rr',
      timeGrains: ['month', 'year'],
    },
  ],

  measures: [
    {
      key: 'total_reports',
      expression: '*',
      tableAlias: 'rr',
      aggregateFunction: 'COUNT',
      unit: '',
    },
  ],

  joins: [
    {
      // LEFT JOIN iam_account — exercises D1-bis cross-BC SQL join
      // cardinality 'one': one account per report, does not multiply rows
      tableAlias: 'ia',
      sql: 'LEFT JOIN iam_account ia ON ia.id = rr.account_id',
      type: 'left',
      cardinality: 'one',
    },
  ],

  tenantColumns: {
    // reporting_report: scalar tenant_id UUID FK; nullable = system reports visible to all
    rr: {
      column: 'tenant_id',
      isArray: false,
      nullable: true,
    },
    // iam_account: no independent tenant column in this join context;
    // nullable so engine emits NULL-branch and does not reject the cube
    ia: {
      column: 'tenant_id',
      isArray: false,
      nullable: true,
    },
  },
};
