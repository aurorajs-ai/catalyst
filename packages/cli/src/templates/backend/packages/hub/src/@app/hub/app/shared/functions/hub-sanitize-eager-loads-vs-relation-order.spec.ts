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
 *     related table SOLELY to resolve the ORDER BY/WHERE column — its SELECT
 *     list is always `getColumns(baseTable)` (the base table's own columns),
 *     never the joined table's. The join is a SQL-level dependency for
 *     sorting/filtering; it never shapes the response.
 *
 * Verified below against the REAL `hubSanitizeEagerLoads` and the REAL
 * `DrizzleCriteria` (both already depended on by `backend/`) — not by
 * reading the rule or the column definition. CONCLUSION: no gap in either
 * BR-HUB-APP-003 or `hubSanitizeEagerLoads()` — both are correct as written.
 * Recorded in `openspec/changes/generate-cross-bc-drizzle-relations/`.
 */
import { hubSanitizeEagerLoads } from '@app/hub/app/shared';
import { DrizzleCriteria, QueryStatement } from '@aurorajs.dev/core-back';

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
});
