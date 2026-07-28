import { AggregationBlock, OrderClause, QueryStatement, CQMetadata, ICriteria } from '../../../domain';
/** RQB v2 `where` shape produced by the translation — Aurora operator keys renamed. */
export type DrizzleRqbWhere = Record<string, unknown>;
/** RQB v2 `with` (relations) shape produced by the translation. */
export type DrizzleRqbWith = Record<string, true | {
    where?: DrizzleRqbWhere;
    orderBy?: Record<string, 'asc' | 'desc'>;
    limit?: number;
    offset?: number;
    with?: DrizzleRqbWith;
}>;
/** Translation result served natively by Drizzle's RQB v2 `db.query.<table>.findMany`. */
export interface DrizzleRqbTranslation {
    engine: 'rqb';
    where?: DrizzleRqbWhere;
    with?: DrizzleRqbWith;
    orderBy?: Record<string, 'asc' | 'desc'>;
    limit?: number;
    offset?: number;
}
/**
 * Translation result that RQB v2 cannot express (order-by-relation-column, or
 * any aggregation) — routed to Drizzle's core select builder with an explicit
 * join, per the SPIKE finding (a) and the aggregation requirement.
 */
export interface DrizzleCoreFallbackTranslation {
    engine: 'core';
    reason: 'order-by-relation' | 'aggregation';
    where?: DrizzleRqbWhere;
    with?: DrizzleRqbWith;
    orderBy?: OrderClause[];
    aggregation?: AggregationBlock;
    limit?: number;
    offset?: number;
}
export type DrizzleQueryTranslation = DrizzleRqbTranslation | DrizzleCoreFallbackTranslation;
/**
 * A Drizzle pg-core table (or any object exposing its columns as properties).
 * Typed as `object` rather than `Record<string, unknown>` because
 * `PgTableWithColumns` has no index signature — the seam still needs dynamic
 * (bracket-notation) column lookups by field name, done via a narrow internal
 * cast at the point of use.
 */
export type DrizzleTableLike = object;
/** A relation join descriptor supplied by the caller (repository) for the core builder fallback. */
export interface DrizzleRelationJoin {
    table: DrizzleTableLike;
    sourceColumn: unknown;
    targetColumn: unknown;
}
/**
 * Structural shape of a SINGLE entry inside `db._.relations[queryKey].relations`
 * — RQB v2's processed `One`/`Many` relation object (`defineRelations` output).
 * SPIKEd directly against a live `drizzle()` instance (`relationType`,
 * `sourceColumns`/`targetColumns`, `targetTable`, `targetTableName` are the real
 * accessor names on both classes). Kept structural/narrow, mirroring
 * `DrizzleCoreBuilder`, so
 * `DrizzleRepositoryBase.resolveRelationJoins` can be unit-tested with a
 * plain object instead of a live Drizzle relation instance.
 */
export interface DrizzleProcessedRelation {
    relationType: 'one' | 'many';
    sourceColumns: unknown[];
    targetColumns: unknown[];
    targetTable: DrizzleTableLike;
    /** Schema key of the target table — needed to walk NESTED relation validation one level down (`assertKnownRelations`). */
    targetTableName: string;
}
/**
 * The RQB v2 relational config a repository holds so relation filters
 * (EXISTS-on-parent) can be compiled to SQL outside `db.query` — i.e. for
 * `$count` and the core builder fallback. Both values come from the
 * `defineRelations(...)` output: `relationsConfig[key].relations` and the
 * config object itself.
 */
export interface DrizzleRelationsContext {
    tableRelations: Record<string, unknown>;
    tablesRelations: Record<string, unknown>;
}
/**
 * Minimal shape of Drizzle's chainable core select builder that the fallback
 * needs — kept narrow and structural so it can be exercised with a mocked
 * builder in unit tests (no live Postgres).
 */
export interface DrizzleCoreBuilder {
    select(selection?: Record<string, unknown>): DrizzleCoreBuilder;
    from(table: unknown): DrizzleCoreBuilder;
    leftJoin(table: unknown, condition: unknown): DrizzleCoreBuilder;
    where(condition: unknown): DrizzleCoreBuilder;
    orderBy(...columns: unknown[]): DrizzleCoreBuilder;
    groupBy(...columns: unknown[]): DrizzleCoreBuilder;
    limit(value: number): DrizzleCoreBuilder;
    offset(value: number): DrizzleCoreBuilder;
}
/**
 * The single DSL→RQB v2 translation seam — successor of `SequelizeCriteria`.
 * ALL Drizzle/RQB v2 knowledge lives here (D3): if the release candidate's
 * shape changes at GA, only this file changes. Implements
 * `ICriteria<QueryStatement, DrizzleQueryTranslation>` (F5 D1) — the
 * port is generic over the translation result, so this adapter declares its
 * REAL output type (`translate()`'s rich descriptor) with zero casts, and
 * the input is the ORM-neutral DSL, with no Sequelize-shaped
 * `QueryStatement` to bridge via structural assignability.
 */
export declare class DrizzleCriteria implements ICriteria<QueryStatement, DrizzleQueryTranslation> {
    implements(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): DrizzleQueryTranslation;
    mergeQueryConstraintStatement(queryStatement: QueryStatement, constraint: QueryStatement): QueryStatement;
    /**
     * Translates a validated Aurora DSL statement into either an RQB v2 query
     * shape or a core-builder fallback descriptor. `implements()` above (the
     * `ICriteria` port method) is validate-then-translate; this method is the
     * raw translation step, public for callers that already hold a validated
     * statement.
     */
    translate(queryStatement: QueryStatement, cQMetadata?: CQMetadata): DrizzleQueryTranslation;
    /**
     * Executes the core select builder fallback for a translation that RQB v2
     * cannot express: joins every relation the `order`/aggregation reference,
     * applies ordering/grouping against the resolved columns, and returns the
     * chainable builder (the caller executes/awaits it). Concentrates the ONLY
     * core-builder knowledge the engine needs, alongside the RQB translation
     * above (D3).
     */
    buildCoreFallbackSelect(db: DrizzleCoreBuilder, baseTable: DrizzleTableLike, relationJoins: Record<string, DrizzleRelationJoin>, translation: DrizzleCoreFallbackTranslation, whereSql?: unknown): DrizzleCoreBuilder;
    /**
     * Compiles a translated RQB v2 `where` object into a drizzle SQL condition,
     * usable outside `db.query` — for `db.$count(table, sql)` and the core
     * builder fallback. Relation keys (EXISTS-on-parent) require the
     * `relationsContext` (from `defineRelations` output); column-only filters
     * work without it. Returns `undefined` for an empty filter.
     */
    whereToSql(table: DrizzleTableLike, where: DrizzleRqbWhere | undefined, relationsContext?: DrizzleRelationsContext): unknown;
    private translateWhereClause;
    private translateWhereLeaf;
    /**
     * Limitation (f) closed (deferred by F1 to F2): re-interprets a filter
     * value that LOOKS like a timestamp (`YYYY-MM-DD HH:mm:ss`) from the
     * request timezone (`cQMetadata.timezone`) into the datasource timezone
     * (`process.env.TZ`), mirroring the Sequelize incumbent's
     * `setSequelizeFunctions` date handling. Arrays (`in`, `between` bounds)
     * are normalized element-wise; everything else passes through untouched.
     */
    private normalizeTimestampFilterValue;
    private translateRelationsBlock;
    private translateRelationNode;
    private hasRelationOrderColumn;
    private toRqbOrderBy;
    /**
     * Public (beyond the fallback-select internals) so a repository can
     * pre-validate, BEFORE calling `buildCoreFallbackSelect`, which relation
     * names a translation's order/aggregation dot-paths actually need — e.g. to
     * reject a to-MANY relation with a descriptive error instead of letting the
     * generic "Unknown relation" throw below surface for a relation the
     * core-builder fallback can never join (see `DrizzleRepositoryBase.resolveRelationJoins`).
     */
    collectNeededRelations(translation: DrizzleCoreFallbackTranslation): string[];
    private relationNameFromField;
    private resolveColumn;
    private buildAggregationSelection;
}
//# sourceMappingURL=drizzle.criteria.d.ts.map