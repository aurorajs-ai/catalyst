import type { Pool } from 'pg';

import {
  checkCardinality,
  compileMeasureExpression,
  REPORT_FILTER_OPERATORS,
  ReportQueryBuilder,
  validateCubeRegistration,
} from '@aurora/modules/index.js';

import { productionPerformanceCube } from './production-performance.cube.js';

describe('productionPerformanceCube', () => {
  it('registers cleanly against the report-engine validator', () => {
    // Boot validation: key uniqueness, ratio measure references, declared filter
    // shape, and every systemReports selection — including its cardinality safety.
    expect(() => validateCubeRegistration(productionPerformanceCube)).not.toThrow();
  });

  it('declares no tenant scoping — production-planning has no tenant column', () => {
    expect(productionPerformanceCube.tenantColumns).toEqual({});
  });

  it('requires exactly the production-order-position-event read permission', () => {
    expect(productionPerformanceCube.requiredPermissions).toEqual([
      'productionPlanning.productionOrderPositionEvent.get',
    ]);
  });

  it('is a client-mode cube under the Producción category', () => {
    expect(productionPerformanceCube.resultMode).toBe('client');
    expect(productionPerformanceCube.category).toBe('Producción');
  });

  it('exposes product, batch, user, equipment and process as dimensions', () => {
    const byKey = new Map(productionPerformanceCube.dimensions.map((d) => [d.key, d]));

    expect(byKey.get('product')).toMatchObject({ expression: 'prod.name', tableAlias: 'prod' });
    expect(byKey.get('batch')).toMatchObject({ expression: 'pos.batch', tableAlias: 'pos' });
    expect(byKey.get('equipment')).toMatchObject({
      expression: 'equip.name',
      tableAlias: 'equip',
    });
    expect(byKey.get('process')).toMatchObject({ expression: 'proc.name', tableAlias: 'proc' });

    // "user" combines name + surname from iam/user, resolved through a LEFT-joined
    // account — no account means no user, so the expression must read from `usr`,
    // never require a non-null account (that would demand an INNER join instead).
    const userDim = byKey.get('user');
    expect(userDim?.tableAlias).toBe('usr');
    expect(userDim?.expression).toContain('usr.name');
    expect(userDim?.expression).toContain('usr.surname');
  });

  it('compiles kilos as SUM(total_weight) scaled by 1000, not any other divisor', () => {
    expect(compileMeasureExpression(productionPerformanceCube, 'kilos')).toBe(
      'SUM(evt.total_weight / 1000.0)',
    );
  });

  it('compiles hours as SUM(total_duration) scaled by 3600, not any other divisor', () => {
    expect(compileMeasureExpression(productionPerformanceCube, 'hours')).toBe(
      'SUM(evt.total_duration / 3600.0)',
    );
  });

  it('compiles kg_per_hour as the ratio of kilos over hours (gross, no process filter)', () => {
    expect(compileMeasureExpression(productionPerformanceCube, 'kg_per_hour')).toBe(
      '(SUM(evt.total_weight / 1000.0))::numeric / NULLIF((SUM(evt.total_duration / 3600.0))::numeric, 0)',
    );
  });

  it('has no many-cardinality join, so every measure is cardinality-safe everywhere', () => {
    const manyJoins = (productionPerformanceCube.joins ?? []).filter(
      (j) => j.cardinality === 'many',
    );
    expect(manyJoins).toEqual([]);

    // checkCardinality must not throw for a selection using ALL dimensions and ALL
    // measures at once — if a join were ever declared 'many' by mistake, this would
    // catch it here instead of at boot.
    expect(() =>
      checkCardinality(productionPerformanceCube, {
        dimensions: ['product', 'batch', 'user', 'equipment', 'process'],
        measures: ['kilos', 'hours', 'kg_per_hour'],
      }),
    ).not.toThrow();
  });

  it('declares the period filter as a half-open [from, to) interval on start_at/end_at', () => {
    const periodFilter = productionPerformanceCube.filters?.find((f) => f.key === 'period');
    expect(periodFilter).toBeDefined();
    expect(periodFilter?.widget).toBe('dateRange');
    expect(periodFilter?.operators).toEqual(['within']);
    expect(periodFilter?.target).toEqual({
      kind: 'interval',
      startSql: 'evt.start_at',
      endSql: 'evt.end_at',
    });

    // Compile the operator directly: an event enters only when
    // `from <= start_at AND end_at < to` — the frontend widget already turns the
    // picked "to" day into local midnight of the day AFTER it, so `< to` covers the
    // whole "to" day.
    const compiled = REPORT_FILTER_OPERATORS.within.compile(
      periodFilter!.target,
      { from: '2026-09-01T00:00:00+02:00', to: '2026-09-08T00:00:00+02:00' },
      'period',
    );
    expect(compiled.sql).toBe('(evt.start_at) >= $period_from AND (evt.end_at) < $period_to');
    expect(compiled.binds).toEqual({
      period_from: '2026-09-01T00:00:00+02:00',
      period_to: '2026-09-08T00:00:00+02:00',
    });
  });

  it('declares exactly the three systemReports the PRD asks for', () => {
    const byName = new Map(
      productionPerformanceCube.systemReports.map((r) => [r.name, r.selection]),
    );
    expect(byName.size).toBe(3);

    expect(
      Array.from(byName.values()).find(
        (s) => s.dimensions.length === 5 && s.dimensions.includes('batch'),
      )?.dimensions,
    ).toEqual(['product', 'batch', 'user', 'equipment', 'process']);

    expect(
      Array.from(byName.values()).find(
        (s) => s.dimensions.length === 3 && s.dimensions.includes('product'),
      )?.dimensions,
    ).toEqual(['product', 'equipment', 'process']);

    expect(
      Array.from(byName.values()).find(
        (s) => s.dimensions.length === 3 && s.dimensions.includes('user'),
      )?.dimensions,
    ).toEqual(['user', 'equipment', 'process']);

    for (const selection of byName.values()) {
      expect(selection.measures).toEqual(['kilos', 'hours', 'kg_per_hour']);
    }
  });

  it('builds a full GROUP BY query joining every dimension table for the widest systemReport', () => {
    const builder = new ReportQueryBuilder({} as Pool);
    const widest = productionPerformanceCube.systemReports.find(
      (r) => r.selection.dimensions.length === 5,
    )!;

    const { sql } = builder.buildSql(productionPerformanceCube, widest.selection, []);

    expect(sql).toBe(
      'SELECT prod.name AS "product", pos.batch AS "batch", ' +
        "TRIM(BOTH ' ' FROM (usr.name || ' ' || COALESCE(usr.surname, ''))) AS \"user\", " +
        'equip.name AS "equipment", proc.name AS "process", ' +
        'SUM(evt.total_weight / 1000.0) AS "kilos", SUM(evt.total_duration / 3600.0) AS "hours", ' +
        '(SUM(evt.total_weight / 1000.0))::numeric / NULLIF((SUM(evt.total_duration / 3600.0))::numeric, 0) AS "kg_per_hour" ' +
        'FROM production_planning_production_order_position_event evt ' +
        'INNER JOIN production_planning_production_order_position pos ON pos.id = evt.production_order_position_id ' +
        'INNER JOIN production_planning_production_order_header hdr ON hdr.id = pos.production_order_header_id ' +
        'INNER JOIN production_planning_product prod ON prod.id = hdr.product_id ' +
        'INNER JOIN production_planning_process proc ON proc.id = evt.process_id ' +
        'LEFT JOIN production_planning_equipment equip ON equip.id = evt.equipment_id ' +
        'LEFT JOIN iam_account acc ON acc.id = evt.account_id ' +
        'LEFT JOIN iam_user usr ON usr.account_id = acc.id ' +
        'GROUP BY prod.name, pos.batch, ' +
        "TRIM(BOTH ' ' FROM (usr.name || ' ' || COALESCE(usr.surname, ''))), equip.name, proc.name",
    );
  });
});
