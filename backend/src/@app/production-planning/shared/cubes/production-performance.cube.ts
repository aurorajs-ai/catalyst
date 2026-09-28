/**
 * Production-planning report cube — production performance per manufacturing event
 * (kilos processed, hours worked, and gross kg/h), grouped by product, batch,
 * user, equipment and process.
 *
 * Key: 'reporting.production-planning.production-performance'
 * Dimensions: product (prod.name), batch (pos.batch), user (usr.name + usr.surname),
 *             equipment (equip.name), process (proc.name)
 * Measures:   kilos (SUM(evt.total_weight) / 1000), hours (SUM(evt.total_duration) / 3600),
 *             kg_per_hour (ratio, gross — net kg/h, over only machines and processes
 *             with weight, is a declared pending item, not built here)
 * Joins:      pos  (one — every event references exactly one position, FK not null)
 *             hdr  (one — every position references exactly one header, FK not null)
 *             prod (one — every header references exactly one product, FK not null)
 *             proc (one — every event references exactly one process, FK not null)
 *             equip(one — equipmentId nullable, at most one equipment row per event)
 *             acc  (one — accountId nullable, at most one account row per event)
 *             usr  (one — iam/user declares accountId one-to-one, at most one per account)
 * Mode:       client
 *
 * No `many` join exists on this cube: every join walks OUTWARD from the fact table
 * (event → position → header → product, event → process/equipment/account → user),
 * never through a pivot or a one-to-many child, so SUM(kilos)/SUM(hours) is safe for
 * every dimension combination declared below — `checkCardinality` short-circuits
 * (zero many-cardinality joins).
 *
 * Location (design D14): lives in production-planning — the BC that owns the fact
 * table (`production_planning_production_order_position_event`) — even though two
 * joins (`acc`, `usr`) read iam tables.
 *
 * D1-bis: `acc`/`usr` are iam tables joined by raw SQL for read-only aggregation.
 * This is a deliberate, documented relaxation (HR-BRIDGES-001 governs TypeScript
 * imports, not SQL) — no cross-@app TypeScript import is made here (HR-PORTS-001
 * COMPLY): the engine finds this cube only through `ReportEngineModule.forFeature`.
 *
 * No soft-delete guard: production-planning uses HARD delete (`deletedAt` is vestigial
 * and never populated), same convention as the iam `accounts-by-role` cube. No `baseFilter` is
 * needed: every event counts, including cleaning, setup and initial weighing — there
 * is no process-type exclusion.
 *
 * tenantColumns: intentionally EMPTY (D1). production-planning declares
 * `hasTenant: false` (verified in `cliter/production-planning/*.aurora.yaml`), so
 * none of its own tables carry a tenant column. `iam_account` DOES carry `d_tenants`,
 * but it is joined here only to resolve the operator's name via `iam_user` — this
 * cube reports on production-planning data, not on iam accounts, so no tenant
 * predicate is declared for `acc` either (owner decision — do not add one).
 *
 * HR-PORTS-001 COMPLY: no imports from any other @app BC.
 * HR-BRIDGES-001 COMPLY: no cross-@app TypeScript imports; cube registered via DI.
 */
import type { ReportCube } from '@aurora/modules/index.js';

export const productionPerformanceCube: ReportCube = {
  key: 'reporting.production-planning.production-performance',
  category: 'Producción',
  description:
    'Rendimiento de producción por evento: kilos procesados, horas trabajadas y kg/h brutos.',
  resultMode: 'client',
  /**
   * This report aggregates data from the production order position event log.
   * Access is restricted to accounts that can read that log directly, so a user who
   * cannot see individual events cannot see aggregated production data either.
   */
  requiredPermissions: ['productionPlanning.productionOrderPositionEvent.get'],

  // Primary (fact) table — one row per manufacturing event.
  primaryTableAlias: 'evt',
  primaryTableSql: 'production_planning_production_order_position_event evt',

  dimensions: [
    {
      key: 'product',
      expression: 'prod.name',
      tableAlias: 'prod',
      display: { label: 'Producto' },
    },
    {
      key: 'batch',
      expression: 'pos.batch',
      tableAlias: 'pos',
      display: { label: 'Lote' },
    },
    {
      key: 'user',
      // No account (evt.accountId NULL) or no linked iam_user → both LEFT joins yield
      // NULL, so TRIM(NULL || ...) is NULL — the row groups under a NULL "user" value
      // instead of being dropped (an INNER join would have excluded it).
      expression: "TRIM(BOTH ' ' FROM (usr.name || ' ' || COALESCE(usr.surname, '')))",
      tableAlias: 'usr',
      display: { label: 'Usuario' },
    },
    {
      key: 'equipment',
      expression: 'equip.name',
      tableAlias: 'equip',
      display: { label: 'Equipo' },
    },
    {
      key: 'process',
      expression: 'proc.name',
      tableAlias: 'proc',
      display: { label: 'Proceso' },
    },
  ],

  measures: [
    {
      kind: 'aggregate',
      key: 'kilos',
      // total_weight is stored in grams; /1000 gives kilograms.
      expression: 'evt.total_weight / 1000.0',
      tableAlias: 'evt',
      aggregateFunction: 'SUM',
      unit: 'kg',
      display: { label: 'Kilos', columnType: 'NUMBER', size: 140, minSize: 100 },
    },
    {
      kind: 'aggregate',
      key: 'hours',
      // total_duration is stored in seconds; /3600 gives hours.
      expression: 'evt.total_duration / 3600.0',
      tableAlias: 'evt',
      aggregateFunction: 'SUM',
      unit: 'h',
      display: { label: 'Horas', columnType: 'NUMBER', size: 140, minSize: 100 },
    },
    {
      kind: 'ratio',
      key: 'kg_per_hour',
      // Gross kg/h — over ALL events, no filter by process. Net kg/h (excluding
      // cleaning/setup) is a declared pending item, not built here.
      numerator: 'kilos',
      denominator: 'hours',
      unit: 'kg/h',
      display: { label: 'Kg/h (bruto)', columnType: 'NUMBER', size: 140, minSize: 100 },
    },
  ],

  joins: [
    {
      // INNER JOIN — production_order_position_id is NOT NULL: every event belongs
      // to exactly one position. Cardinality 'one': does not multiply fact rows.
      tableAlias: 'pos',
      sql: 'INNER JOIN production_planning_production_order_position pos ON pos.id = evt.production_order_position_id',
      type: 'inner',
      cardinality: 'one',
    },
    {
      // INNER JOIN — production_order_header_id is NOT NULL on position: every
      // position belongs to exactly one header. Cardinality 'one'.
      tableAlias: 'hdr',
      sql: 'INNER JOIN production_planning_production_order_header hdr ON hdr.id = pos.production_order_header_id',
      type: 'inner',
      cardinality: 'one',
    },
    {
      // INNER JOIN — product_id is NOT NULL on header: every header references
      // exactly one product. Cardinality 'one'.
      tableAlias: 'prod',
      sql: 'INNER JOIN production_planning_product prod ON prod.id = hdr.product_id',
      type: 'inner',
      cardinality: 'one',
    },
    {
      // INNER JOIN — process_id is NOT NULL on the event: every event references
      // exactly one process. Cardinality 'one'.
      tableAlias: 'proc',
      sql: 'INNER JOIN production_planning_process proc ON proc.id = evt.process_id',
      type: 'inner',
      cardinality: 'one',
    },
    {
      // LEFT JOIN — equipment_id is nullable on the event (not every event uses
      // equipment). At most one equipment row per event either way. Cardinality 'one'.
      tableAlias: 'equip',
      sql: 'LEFT JOIN production_planning_equipment equip ON equip.id = evt.equipment_id',
      type: 'left',
      cardinality: 'one',
    },
    {
      // LEFT JOIN — account_id is nullable on the event (an event may have no
      // operator recorded). At most one account row per event. Cardinality 'one'.
      tableAlias: 'acc',
      sql: 'LEFT JOIN iam_account acc ON acc.id = evt.account_id',
      type: 'left',
      cardinality: 'one',
    },
    {
      // LEFT JOIN — iam_user.accountId is declared one-to-one (cliter/iam/user.aurora.yaml):
      // no account (evt.accountId NULL) means no user, so this stays LEFT, never INNER.
      // At most one user row per account. Cardinality 'one'.
      tableAlias: 'usr',
      sql: 'LEFT JOIN iam_user usr ON usr.account_id = acc.id',
      type: 'left',
      cardinality: 'one',
    },
  ],

  // Declared date-range filter, separate from the dimensions (it narrows rows
  // without adding a GROUP BY column). Compiles to
  // `(evt.start_at) >= $from AND (evt.end_at) < $to` — an event enters only when its
  // OWN [start_at, end_at) window falls inside the picked period. The frontend
  // dateRange widget converts the picked "to" day into local midnight of the day
  // AFTER it, so the whole "to" day is included on the caller's side; an in-progress
  // event (end_at IS NULL) never matches, same as every other `within` filter.
  filters: [
    {
      key: 'period',
      label: 'Periodo',
      widget: 'dateRange',
      operators: ['within'],
      target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
    },
  ],

  tenantColumns: {},

  // Three curated instances (Tradichem PRD): the full breakdown, then two narrower
  // views that drop batch or product respectively. `name` is the find-or-create key
  // for the seeder — renaming any entry deletes the existing row (and its favorites).
  systemReports: [
    {
      name: 'Rendimiento por producto, lote, usuario, equipo y proceso',
      selection: {
        dimensions: ['product', 'batch', 'user', 'equipment', 'process'],
        measures: ['kilos', 'hours', 'kg_per_hour'],
      },
    },
    {
      name: 'Rendimiento por producto, equipo y proceso',
      selection: {
        dimensions: ['product', 'equipment', 'process'],
        measures: ['kilos', 'hours', 'kg_per_hour'],
      },
    },
    {
      name: 'Rendimiento por usuario, equipo y proceso',
      selection: {
        dimensions: ['user', 'equipment', 'process'],
        measures: ['kilos', 'hours', 'kg_per_hour'],
      },
    },
  ],
};
