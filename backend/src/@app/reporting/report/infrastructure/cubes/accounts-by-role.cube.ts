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
 * D1-bis: This cube joins iam_account, iam_role_account, and iam_role — tables that belong
 * to the IAM bounded context. Since the reporting BC owns this cube definition, this is a
 * deliberate, documented relaxation of data-isolation for read-only aggregation (D1-bis).
 * It is NOT a violation of HR-BRIDGES-001, which governs TypeScript imports between @app BCs,
 * not SQL joins. No cross-@app TypeScript imports are made here.
 *
 * No soft-delete guard: Aurora IAM uses HARD delete. No model declares Sequelize `paranoid`
 * (verified: zero `paranoid: true` across the backend), so destroy() removes rows physically.
 * The deleted_at column is vestigial and never populated — no deleted_at filter is needed.
 *
 * tenantColumns: The scoper interpolates the column expression literally into the WHERE clause.
 * For multi-table cubes the expression must be fully qualified with the table alias.
 * Neither the pivot (ra) nor the lookup (r) carries its own tenant column; they are scoped
 * transitively through the fact table (acc). All three entries point to acc.d_tenants.
 *   - acc: primary — holds d_tenants (uuid[] array, never null for real accounts).
 *   - ra:  pivot   — no tenant column; points to acc.d_tenants (transitive scoping).
 *   - r:   lookup  — no tenant column; points to acc.d_tenants (transitive scoping).
 *
 * HR-PORTS-001 COMPLY: no imports from any other @app BC.
 * HR-BRIDGES-001 COMPLY: no cross-@app TypeScript imports; cube registered via DI.
 */
import type { ReportCube } from '@aurora/modules/index.js';

export const accountsByRoleCube: ReportCube = {
  key: 'reporting.iam.accounts-by-role',
  displayName: 'Cuentas por rol',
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
    acc: {
      column: 'acc.d_tenants',
      isArray: true,
      nullable: false,
    },
    // Pivot table — no own tenant column; scoped transitively via acc.d_tenants.
    ra: {
      column: 'acc.d_tenants',
      isArray: true,
      nullable: false,
    },
    // Lookup table — no own tenant column; scoped transitively via acc.d_tenants.
    r: {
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
