/**
 * IAM report cube — counts IAM accounts grouped by role and active status.
 *
 * Key: 'reporting.iam.accounts-by-role'
 * Dimensions: role (r.name), is_active (acc.is_active)
 * Measures:   total_accounts (COUNT(*))
 * Joins:      iam_role_account ra (many — one account has several roles, multiplies rows)
 *             iam_role r         (one  — one role per pivot row, does not multiply further)
 * Mode:       client
 *
 * Location (design D14): a cube lives in the bounded context that owns its FACT table —
 * here `iam_account`, owned by iam — even though the reporting BC still defines the report
 * engine framework itself. Registered via `ReportEngineModule.forFeature([accountsByRoleCube])`
 * in `@api/iam/iam.module.ts`. `key` and system report name (`Cuentas por rol`) MUST NOT
 * change: the loader matches an existing `reporting_report` row (and its favorites) by
 * these two fields, so changing either orphans that row instead of reusing it.
 *
 * D1-bis: this cube joins iam_account, iam_role_account, and iam_role — all IAM tables, so
 * the joins below are intra-BC SQL, not a cross-BC concern. No cross-@app TypeScript imports
 * are made here (HR-PORTS-001 / HR-BRIDGES-001 COMPLY) — the engine finds this cube only
 * through `ReportEngineModule.forFeature`, never by importing it directly.
 *
 * No soft-delete guard: Aurora IAM uses HARD delete. No model declares Sequelize `paranoid`
 * (verified: zero `paranoid: true` across the backend), so destroy() removes rows physically.
 * The deleted_at column is vestigial and never populated — no deleted_at filter is needed.
 *
 * tenantColumns (D1 — optional per alias): only `iam_account`
 * carries its own tenant column (`d_tenants`, uuid[]) among `iam_account`, `iam_role_account`,
 * and `iam_role` — verified in `iam-drizzle-account.schema.ts`; the other two tables'
 * owning YAMLs declare `hasTenant: false`. Only `acc` gets an entry; `ra` and `r` get none —
 * the generated row set is identical to declaring the same `acc.d_tenants` predicate three
 * times, because a predicate on the primary table already scopes every joined row.
 *
 * HR-PORTS-001 COMPLY: no imports from any other @app BC.
 * HR-BRIDGES-001 COMPLY: no cross-@app TypeScript imports; cube registered via DI.
 */
import type { ReportCube } from '@aurora/modules/index.js';

export const accountsByRoleCube: ReportCube = {
  key: 'reporting.iam.accounts-by-role',
  category: 'IAM',
  description: 'Número de cuentas agrupadas por rol y estado de actividad.',
  resultMode: 'client',
  /**
   * This report aggregates data from iam_account and iam_role — IAM domain tables.
   * Access is restricted to accounts that hold the IAM account read permission,
   * ensuring that a user who cannot read accounts directly also cannot see aggregated
   * account data through this report.
   */
  requiredPermissions: ['iam.account.get', 'iam.role.get'],

  // Primary (fact) table
  primaryTableAlias: 'acc',
  primaryTableSql: 'iam_account acc',

  dimensions: [
    {
      key: 'role',
      expression: 'r.name',
      tableAlias: 'r',
      display: { label: 'Rol' },
    },
    {
      key: 'is_active',
      expression: 'acc.is_active',
      tableAlias: 'acc',
      display: { label: 'Activo' },
    },
  ],

  measures: [
    {
      kind: 'aggregate',
      key: 'total_accounts',
      expression: '*',
      tableAlias: 'acc',
      aggregateFunction: 'COUNT',
      unit: '',
      display: {
        label: 'Nº de cuentas',
        columnType: 'NUMBER',
        // no align override: NUMBER/measure default to right-aligned (handoff §4)
        size: 160,
        minSize: 120,
      },
    },
  ],

  joins: [
    {
      // INNER JOIN iam_role_account — cardinality 'many': one account can have several roles,
      // so this join multiplies rows. COUNT(*) is safe; SUM/AVG on fact-table columns would not be.
      tableAlias: 'ra',
      sql: 'INNER JOIN iam_role_account ra ON ra.account_id = acc.id',
      type: 'inner',
      cardinality: 'many',
    },
    {
      // INNER JOIN iam_role — cardinality 'one': one role per pivot row, does not multiply further.
      tableAlias: 'r',
      sql: 'INNER JOIN iam_role r ON r.id = ra.role_id',
      type: 'inner',
      cardinality: 'one',
    },
  ],

  tenantColumns: {
    // Primary fact table — holds d_tenants as uuid[] (not nullable for real accounts).
    // `ra` (pivot) and `r` (lookup) declare NO entry (D1): neither carries its own
    // tenant column, and this predicate on the primary table already scopes every
    // row the joins produce — an entry per alias is no longer required.
    acc: {
      column: 'acc.d_tenants',
      isArray: true,
      nullable: false,
    },
  },

  // Curated system-report instance. `name` MUST stay 'Cuentas por rol' — it reproduces
  // today's fabricated minimal instance (displayName + first dimension/measure), so the
  // find-or-create key does not reset the existing DB row (or its favorites). See
  // design.md D6 before renaming this instance.
  systemReports: [
    {
      name: 'Cuentas por rol',
      selection: { dimensions: ['role'], measures: ['total_accounts'] },
    },
  ],
};
