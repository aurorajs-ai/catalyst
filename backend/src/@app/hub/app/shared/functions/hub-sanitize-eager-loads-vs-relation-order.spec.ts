/**
 * MEASUREMENT (`generate-cross-bc-drizzle-relations`, tasks.md group 8) —
 * settles, by test rather than by reading either side, the apparent
 * contradiction the field investigation surfaced:
 *
 *   - BR-HUB-APP-003 (active, blocking) states `hubSanitizeEagerLoads()`
 *     strips `relations`/`include` from the four HUB read paths
 *     (`hubFindAppById`, `hubFindApp`, `hubGetApps`, `hubPaginateApps`), so
 *     that a client can never eager-load `OAuthApplication` (and its
 *     one-shot `secret`) through any of them.
 *   - The frontend's HubApp list column definition consumes
 *     `application.name` as a SORTABLE, FILTERABLE, SEARCHABLE column on
 *     those same reads.
 *
 * Both statements are true, and they do not conflict, because sorting/
 * filtering by a cross-BC column and HYDRATING that column's related row are
 * two independent mechanisms in `DrizzleCriteria` (`packages/core-back`):
 *
 *   - `translateRelationsBlock` (relation SHAPING — the `with`/`relations`
 *     result that puts an `application: {...}` object on the response) is
 *     built ONLY from `QueryStatement.relations` — exactly the key
 *     `hubSanitizeEagerLoads` deletes.
 *   - A dot-path `order`/`where` field (e.g. `application.name`) triggers
 *     `hasRelationOrderColumn` and falls back to the CORE BUILDER path
 *     (`engine: 'core', reason: 'order-by-relation'`), which `leftJoin`s the
 *     related table SOLELY to resolve the ORDER BY/WHERE column. The join is
 *     a SQL-level dependency for sorting/filtering; it never shapes the
 *     response.
 *
 * CORRECTION (Judgment Day round 2). This header used to claim the core
 * fallback's SELECT list is "always `getColumns(baseTable)` … never the
 * joined table's". Measured, that is false when the statement carries an
 * `aggregation` block: `buildCoreFallbackSelect` then calls
 * `buildAggregationSelection`, which does
 * `selection[groupField] = this.resolveColumn(baseTable, relationJoins, groupField)`
 * — a dot-path `groupBy` entry resolves to the JOINED table's column and
 * lands in the SELECT list. And `hubSanitizeEagerLoads` strips only
 * `relations`/`include`, never `aggregation`. The accurate statement is
 * narrower: WITHOUT an aggregation block the SELECT list is
 * `getColumns(baseTable)`; WITH one it is whatever the aggregation block
 * names, joined columns included. Both are asserted below.
 *
 * The CONCLUSION is unchanged, and it never rested on that sentence:
 *   1. relation SHAPING still comes only from `relations` — the key
 *      `hubSanitizeEagerLoads` deletes — so no `OAuthApplication` ROW is ever
 *      hydrated onto the response;
 *   2. `MaskedPropertyQueryGuard.assertAggregationSafe` (`core-back`) walks
 *      `aggregation.groupBy[]` and `aggregation.fields[].field` through
 *      relation hops and REJECTS a dot-path resolving to a masked property —
 *      `OAuthApplication.secret` is `type: password`, hence masked — so the
 *      aggregation path cannot reach the one-shot secret either;
 *   3. `cliter/hub/app.aurora.yaml` excludes `count`/`max`/`min`/`sum`, so
 *      HUB emits no aggregation endpoint at all.
 * There is no hole in BR-HUB-APP-003 or in `hubSanitizeEagerLoads()`; the
 * written justification for that verdict was partly wrong and is now right.
 * The residual — a NON-masked joined column reaching a SELECT list via
 * `groupBy`, keyed by its literal dot-path so `@Format` skips it — is the
 * MEDIUM finding deferred to T-22, a `packages/core-back` criteria concern.
 *
 * Verified below against the REAL `hubSanitizeEagerLoads`, the REAL
 * `DrizzleCriteria` and the REAL `hubAppTable`/`oAuthApplicationTable` (all
 * already depended on by `backend/`) — not by reading the rule or the column
 * definition. Recorded in
 * `openspec/changes/generate-cross-bc-drizzle-relations/`.
 */
import { hubAppTable } from '@app/hub/app/index.js';
import { hubSanitizeEagerLoads } from '@app/hub/app/shared/index.js';
import { oAuthApplicationTable } from '@app/o-auth/application/index.js';
import { DrizzleCriteria, QueryStatement } from '@aurorajs.dev/core-back';
import { getTableColumns } from 'drizzle-orm';

/**
 * Minimal chainable recorder standing in for the Drizzle core builder — the
 * only way to observe the SELECT list `buildCoreFallbackSelect` composes
 * without a live database. Mirrors `core-back`'s own
 * `drizzle.criteria.spec.ts::createMockCoreBuilder`.
 */
function createMockCoreBuilder(): {
  builder: unknown;
  calls: Record<string, unknown[][]>;
} {
  const calls: Record<string, unknown[][]> = {
    from: [],
    groupBy: [],
    leftJoin: [],
    limit: [],
    offset: [],
    orderBy: [],
    select: [],
    where: [],
  };

  const builder: Record<string, (...args: unknown[]) => unknown> = {};
  for (const method of Object.keys(calls)) {
    builder[method] = (...args: unknown[]) => {
      calls[method].push(args);
      return builder;
    };
  }

  return { builder, calls };
}

const APPLICATION_JOIN = {
  application: {
    sourceColumn: hubAppTable.applicationId,
    table: oAuthApplicationTable,
    targetColumn: oAuthApplicationTable.id,
  },
};

describe('MEASUREMENT — BR-HUB-APP-003 vs application.name sortable/filterable (tasks.md group 8)', () => {
  it('a client-supplied eager-load of `application` is stripped, but `order` survives sanitisation untouched', () => {
    const statement: QueryStatement & { include?: unknown } = {
      order: [{ dir: 'asc', field: 'application.name' }],
      relations: { application: true },
    };

    const sanitized = hubSanitizeEagerLoads(statement);

    expect(sanitized?.relations).toBeUndefined();
    expect((sanitized as { include?: unknown } | undefined)?.include).toBeUndefined();
    expect(sanitized?.order).toEqual([{ dir: 'asc', field: 'application.name' }]);
  });

  it('sorting by application.name — with NO eager-load requested at all — never asks the criteria translator to shape the relation', () => {
    const statement: QueryStatement = {
      order: [{ dir: 'asc', field: 'application.name' }],
    };

    const translation = new DrizzleCriteria().implements(statement);

    // the sort still resolves (falls back to the join-only core builder)...
    expect(translation.engine).toBe('core');
    expect((translation as { reason?: string }).reason).toBe('order-by-relation');
    // ...but relation SHAPING was never requested — `with` only ever comes
    // from `queryStatement.relations`, which this statement never declared.
    expect(translation.with).toBeUndefined();
  });

  it('the SAME request a real HUB read handler receives — eager-load AND cross-BC sort together — keeps the sort but drops the shaping once sanitised', () => {
    // Mirrors exactly what `HubPaginateAppsHandler.main()` does: sanitize
    // BEFORE the statement reaches the repository/criteria layer.
    const clientRequestedStatement: QueryStatement & { include?: unknown } = {
      order: [{ dir: 'asc', field: 'application.name' }],
      relations: { application: true },
      where: { application: { name: { iLike: '%acme%' } } },
    };

    const sanitized = hubSanitizeEagerLoads(clientRequestedStatement)!;
    const translation = new DrizzleCriteria().implements(sanitized);

    // `where`/`order` referencing the cross-BC column survive and translate.
    expect(translation.where).toBeDefined();
    expect(translation.engine).toBe('core');
    expect((translation as { reason?: string }).reason).toBe('order-by-relation');
    // relation shaping is gone: sanitisation removed the ONLY key that could
    // have produced it. No `OAuthApplication` row is ever hydrated by this
    // translation, however the resulting query is filtered or ordered.
    expect(translation.with).toBeUndefined();
  });

  it('the core fallback SELECTs only the base table\'s own columns — the joined OAuthApplication columns never enter the projection', () => {
    // The assertion this suite was missing. Without it, deleting
    // `getColumns(baseTable)` from `buildCoreFallbackSelect` left every test
    // above green: they only ever inspected `with`, `engine`, `reason` and
    // `where`, never the projection the join could have widened.
    const statement: QueryStatement = {
      order: [{ dir: 'asc', field: 'application.name' }],
    };
    const translation = new DrizzleCriteria().implements(statement);

    const { builder, calls } = createMockCoreBuilder();
    new DrizzleCriteria().buildCoreFallbackSelect(
      builder as never,
      hubAppTable as never,
      APPLICATION_JOIN as never,
      translation as never,
    );

    expect(calls.leftJoin).toHaveLength(1);
    expect((calls.leftJoin[0] as unknown[])[0]).toBe(oAuthApplicationTable);

    const [selection] = calls.select[0] as [Record<string, unknown>];
    // `getTableColumns`, not `Object.keys(hubAppTable)`: the pgTable object
    // also carries non-column members (`enableRLS`, the symbol-keyed Drizzle
    // internals), which the projection rightly omits.
    const baseColumnNames = Object.keys(getTableColumns(hubAppTable));
    expect(Object.keys(selection).sort()).toEqual([...baseColumnNames].sort());
    // The decisive one: nothing in the projection belongs to the joined
    // table, so no `secret` column can ride in on the sort's join.
    expect(Object.keys(selection)).not.toContain('secret');
  });

  it('WITH an aggregation block the projection DOES carry a joined column — the narrow, measured limit of the statement above', () => {
    // `buildCoreFallbackSelect` swaps `getColumns(baseTable)` for
    // `buildAggregationSelection`, whose `groupBy` entries resolve through
    // `relationJoins`. `hubSanitizeEagerLoads` never strips `aggregation`, so
    // this reaches the criteria layer intact. What stops it being a hole for
    // BR-HUB-APP-003 is elsewhere (the masked-property query guard, plus
    // hub/app excluding every aggregation operation) — NOT the SELECT list,
    // which is exactly what the old header got wrong.
    const statement: QueryStatement = {
      aggregation: {
        fields: [{ field: 'id', fn: 'count' }],
        groupBy: ['application.name'],
      },
    };
    const sanitized = hubSanitizeEagerLoads(statement)!;
    expect((sanitized as { aggregation?: unknown }).aggregation).toBeDefined();

    const translation = new DrizzleCriteria().implements(sanitized);

    const { builder, calls } = createMockCoreBuilder();
    new DrizzleCriteria().buildCoreFallbackSelect(
      builder as never,
      hubAppTable as never,
      APPLICATION_JOIN as never,
      translation as never,
    );

    const [selection] = calls.select[0] as [Record<string, unknown>];
    expect(Object.keys(selection)).toContain('application.name');
    expect(selection['application.name']).toBe(oAuthApplicationTable.name);
  });
});
