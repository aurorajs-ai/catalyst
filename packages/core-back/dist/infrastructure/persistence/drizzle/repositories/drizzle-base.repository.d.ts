import { AuditingRunner, QueryStatement, WhereClause } from '../../../../domain/persistence';
import { CQMetadata, LiteralObject } from '../../../../domain/types';
import { MaskedPropertyQueryExemption } from '../../../../modules/type-handlers/masked-properties/masked-property-exemption';
import { DrizzleCoreFallbackTranslation, DrizzleCriteria, DrizzleQueryTranslation, DrizzleRelationJoin, DrizzleRelationsContext, DrizzleTableLike } from '../drizzle.criteria';
/**
 * Minimal execution surface of a Drizzle database handle (or a transaction
 * handle — both expose the same API, which is what lets the tx thread through
 * `repositoryOptions` transparently). Kept structural so unit tests mock it
 * without a live Postgres.
 */
export interface DrizzleDatabaseLike {
    query: Record<string, {
        findMany: (config?: LiteralObject) => Promise<LiteralObject[]>;
        findFirst: (config?: LiteralObject) => Promise<LiteralObject | null | undefined>;
    }>;
    $count: (table: unknown, whereSql?: unknown) => Promise<number>;
    select: (selection?: Record<string, unknown>) => any;
    insert: (table: unknown) => any;
    update: (table: unknown) => any;
    delete: (table: unknown) => any;
    transaction?: (callback: (tx: DrizzleDatabaseLike) => Promise<unknown>) => Promise<unknown>;
}
/**
 * Shared plumbing of the two Drizzle repositories (base + catalyst): field
 * contract, connection resolution (transaction threading), DSL execution via
 * RQB v2 / core-builder fallback, `.returning()` write paths, and the
 * `23505`→`ConflictException` mapping. It deliberately declares NO
 * `IRepository` method — each concrete repository implements its own flavor
 * (CQMetadata + mapper vs HandlerMeta + timestamps), mirroring the Sequelize
 * pair.
 */
export declare abstract class DrizzleRepositoryBase {
    /** Port-compat handle (`IRepository.repository`) — points to the pg-core table. */
    repository: any;
    /** The Drizzle database handle (injected via `DRIZZLE_CONNECTION`). */
    db: DrizzleDatabaseLike;
    /** The pg-core table this repository persists. */
    table: DrizzleTableLike;
    /** Key of this table inside `db.query` (RQB v2 registry). */
    queryKey: string;
    /** RQB v2 relational config, needed to compile relation filters to SQL for `$count`/core builder. */
    relationsContext?: DrizzleRelationsContext;
    /** Join descriptors for the core-builder fallback (order-by-relation, aggregation). */
    relationJoins: Record<string, DrizzleRelationJoin>;
    /** The single DSL→RQB v2 translation seam. */
    criteria: DrizzleCriteria;
    aggregateName: string;
    /** Auditing path identifier (defaults to `aggregateName` when unset). */
    modelPath?: string;
    auditingRunner: AuditingRunner;
    /**
     * Resolves the effective connection: the Drizzle `tx` handle traveling via
     * `repositoryOptions.transaction` (callback-scoped `db.transaction`) or the
     * base connection. The `IRepository` surface does not change — only what
     * travels inside `repositoryOptions` does.
     */
    protected getConnection(repositoryOptions?: LiteralObject): DrizzleDatabaseLike;
    /**
     * Rejects a `queryStatement` that references a `secret`/`password` property of
     * `this.aggregateName` from `where`, `order`, or `aggregation` — unless `exemption` names the
     * exact property. Called from every `composeStatement*Hook` / `countStatementPaginateHook`
     * default below (design D1); a subclass that overrides a hook WITHOUT delegating to the
     * framework default bypasses the guard for that operation — a recorded residual, not a defect
     * of this method.
     *
     * Fail-open for an aggregate absent from the registry (no `FieldSchema` to check against) — see
     * `masked-property-registry.ts` and the `masked-property-query-guard` spec's own scoping
     * requirement.
     */
    protected assertQueryAvoidsMaskedProperties(queryStatement?: QueryStatement, exemption?: MaskedPropertyQueryExemption): void;
    protected translateStatement(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): DrizzleQueryTranslation;
    protected compileWhereSql(translation: DrizzleQueryTranslation): unknown;
    /**
     * Resolves the RQB v2 relational context needed to compile relation-key
     * `where` filters (EXISTS-on-parent) OUTSIDE `db.query` — i.e. for `$count`
     * and the core-builder fallback. Derived lazily from the connection's
     * processed relations registry (`db._.relations`, keyed by `queryKey` —
     * the same TablesRelationalConfig RQB itself consults) and cached; an
     * explicitly assigned `relationsContext` takes precedence. Returns
     * `undefined` when the connection carries no relations registry (plain
     * column filters compile fine without it).
     */
    protected resolveRelationsContext(): DrizzleRelationsContext | undefined;
    /**
     * Resolves the join descriptors the core-builder fallback needs to compile
     * an order-by-relation-column or relation-column aggregation/groupBy
     * (`buildCoreFallbackSelect`/`resolveColumn` in `DrizzleCriteria`).
     * `relationJoins` defaults to `{}` and was populated by NOTHING in
     * production — any `order: [{ field: 'user.name' }]` routed to the
     * core-builder fallback with an empty map, which made `resolveColumn` throw
     * the opaque `Unknown relation "user"...` (F4 round1, MERGE-BLOCKING —
     * every generated module with a sortable to-one relation column hit this on
     * the FIRST header click). Mirrors `resolveRelationsContext()`: derives
     * lazily from the connection's processed relations registry
     * (`db._.relations[queryKey].relations`, keyed by `queryKey`) and caches on
     * `relationJoins` itself — an explicit assignment with NO relations
     * registry present (unit tests wire fixtures this way) short-circuits
     * derivation entirely, since there is nothing to derive from or validate
     * against.
     *
     * Only to-ONE relations resolve to a joinable descriptor: a to-MANY join
     * would duplicate the parent row per child (the documented F1 limitation),
     * and `DrizzleRelationJoin` only carries a single source/target column pair
     * anyway. A to-MANY relation is therefore left OUT of the derived map on
     * purpose — `assertJoinableRelations` rejects it here with a message naming
     * the limitation, instead of letting the generic "Unknown relation" throw
     * from deep inside the criteria layer once the join lookup misses.
     *
     * F4 round2 (ITEM 1): the derivation loop + `assertJoinableRelations` run on
     * EVERY call when the relations registry is available (cheap — a handful of
     * object entries), NOT only on the first, cache-populating call. The
     * previous shape short-circuited on `Object.keys(this.relationJoins).length
     * > 0` BEFORE ever reaching the assertion — so a repository instance that
     * had already served ONE to-ONE order/aggregation query (warming the cache)
     * would let a LATER to-MANY dot-path skip validation entirely and fall
     * through to the opaque core-fallback "Unknown relation" error instead of
     * this method's descriptive one. Only the DERIVED JOIN MAP itself is
     * cached (assigned once, reused by reference after) — an explicit
     * assignment (unit tests wire fixtures this way, with no relations
     * registry present) still wins and skips derivation/assertion entirely.
     */
    protected resolveRelationJoins(translation: DrizzleCoreFallbackTranslation): Record<string, DrizzleRelationJoin>;
    /**
     * F4 round2 (ITEM 3): `DrizzleRelationJoin` carries exactly ONE
     * source/target column pair, so a to-ONE relation backed by a COMPOSITE
     * (multi-column) foreign key would silently truncate to
     * `sourceColumns[0]`/`targetColumns[0]` — compiling a join on only PART of
     * the constraint, which can match the wrong row instead of failing loudly.
     * Wrong-by-design if a composite FK is ever introduced — reject it here,
     * naming the relation and the single-column limitation, instead of
     * emitting a silently-partial join.
     *
     * F5 D7 (task 2.3/2.4, symmetry fix): the caller (`resolveRelationJoins`)
     * only invokes this for a relation actually present in
     * `collectNeededRelations(translation)` — the SAME needed-set
     * `assertJoinableRelations` gates the to-MANY guard against. Before this
     * fix, EVERY to-one relation on the table was asserted eagerly, so a
     * composite-FK relation the current order/aggregation never referenced
     * could still fail a query that has nothing to do with it.
     */
    private assertSingleColumnJoin;
    /**
     * Rejects, with a message naming the F1 limitation, any relation name a
     * translation's order/aggregation dot-paths need that resolves to a
     * to-MANY relation — the core-builder fallback can only express a to-ONE
     * join (see `resolveRelationJoins`).
     */
    private assertJoinableRelations;
    /**
     * F5 D7 (task 2.1/2.2) — validates every relation name a `with`/`relations`
     * clause references, at EVERY nesting level, against the schema's
     * processed relations registry, BEFORE the clause reaches RQB v2's
     * `db.query...findMany` or the core-builder fallback's `attachRelations`
     * second query. Both paths pass the SAME `translation.with` straight
     * through with no existence check.
     *
     * Root cause (verified empirically against real drizzle-orm 1.0.0-rc.4,
     * standalone repro outside core-back): a schema with N GENUINELY
     * registered relations loads them ALL simultaneously with zero issue
     * — one-to-one, many-to-many-through-a-pivot, and implicit
     * reverse-relation inference alike. The crash the F4 smoke flagged
     * (`Cannot read properties of undefined (reading 'targetTable')` in
     * `PgDialect.buildRelationalQuery`) reproduces the INSTANT a `with` block
     * names a relation that is NOT registered — even alone — because
     * `buildRelationalQuery` does `tableConfig.relations[k]` and dereferences
     * the result UNCONDITIONALLY, with no existence check of its own. This is
     * NOT a multi-relation assembly defect and NOT an upstream drizzle-orm bug
     * to work around: it is a missing input-validation guard on THIS seam. The
     * smoke's synthetic repro (`{user,client,roles,tenants}` on `iamAccount`)
     * crashed because `client` was never a real relation on that aggregate,
     * not because four relations were requested at once.
     *
     * A no-op when the connection carries no relations registry at all
     * (`resolveRelationsContext()` returns `undefined` — plain unit-test mocks
     * with no `db._.relations` wired) — nothing to validate against, and
     * plain RQB `with: {relation: true}` still compiles fine without it.
     */
    private assertKnownRelationsInWith;
    private assertKnownRelations;
    protected executeFindMany(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): Promise<LiteralObject[]>;
    /**
     * Shapes the requested relations (`translation.with`) onto the FLAT parent
     * rows the core builder fallback returns. The core builder never joins for
     * shaping (only for filter/order/group column resolution), so a query
     * routed there for `order-by-relation`/`aggregation` would otherwise
     * silently drop any `relations` block the caller also asked for. A second,
     * targeted RQB `findMany` scoped to the returned parent ids (`{ id: { in:
     * [...] } }`) reuses the SAME `with` shape the RQB-only path would have
     * used, keeping both engines' row shape and relation semantics identical.
     */
    private attachRelations;
    /**
     * Resolves the JS property name(s) of this table's primary key from its
     * metadata, via the NON-deprecated accessors (`getColumns` — rc.4
     * deprecates `getTableColumns`; `getTableConfig` for table-level composite
     * keys). Composite PK config holds column COPIES, so matching is by DB
     * column name, not object identity.
     */
    protected resolvePrimaryKeyFields(): string[];
    protected executeFindFirst(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): Promise<LiteralObject | null>;
    protected executeCount(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): Promise<number>;
    protected executeAggregate(fn: 'count' | 'sum' | 'max' | 'min' | 'avg', column: string, queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): Promise<number>;
    /**
     * node-postgres returns SQL aggregates (sum/avg, and max/min on numeric
     * columns) as STRINGS over the wire, never a JS number — coerce explicitly.
     * `null`/`undefined` (an aggregate over an empty result set) is preserved
     * as-is rather than coerced (`Number(null)` silently becomes `0`).
     */
    private coerceAggregateNumber;
    /**
     * F5 D7 (task 2.5/2.6) — closes F1 limitation (c): `coerceAggregateNumber`
     * above only ran on `executeAggregate`'s single synthesized row (the
     * port's `max`/`min`/`sum`). A caller-composed `aggregation` block WITH
     * `groupBy` (the general DSL aggregation path — e.g. a reporting cube's
     * grouped stat) returns MULTIPLE rows from the core-builder fallback, each
     * carrying node-postgres's raw STRING for `sum`/`avg` (and `max`/`min` on
     * numeric columns), untouched. Only the AGGREGATE FIELD keys are coerced —
     * `groupBy` columns are left as-is, they are not aggregate values and may
     * be non-numeric (e.g. a text category).
     *
     * F5 round-1 fix: unlike `executeAggregate`'s single value (contractually
     * always numeric per the port), a caller-composed `aggregation` block can
     * target ANY column — `max`/`min` on a timestamp column returns a JS `Date`
     * over the wire, and on a text column a plain non-numeric string.
     * `coerceAggregateNumber`'s unconditional `Number(value)` would silently
     * turn a `Date` into epoch-ms and a non-numeric string into `NaN`. Each
     * field key is therefore coerced through `coerceAggregateFieldValue`,
     * which coerces ONLY genuinely-numeric strings and leaves every other
     * value (Date, non-numeric string, null/undefined) untouched.
     */
    private coerceAggregationRows;
    /**
     * Coerces a SINGLE aggregate field value from `coerceAggregationRows` —
     * unlike `coerceAggregateNumber` (which always assumes a numeric aggregate,
     * the `executeAggregate` port contract), this helper only coerces a value
     * that IS a genuinely numeric string (the node-postgres wire shape for
     * `sum`/`avg`/`count`, and `max`/`min` on numeric columns). Anything else —
     * a `Date` (`max`/`min` on a timestamp column), a non-numeric string
     * (`max`/`min` on a text column), or `null`/`undefined` (aggregate over an
     * empty result set) — passes through unchanged.
     */
    private coerceAggregateFieldValue;
    /**
     * D2/F2 fix (ITEM 2): the seeder's `conflictTarget`/`conflictUpdateFields`
     * allowlist travels through `repositoryOptions` all the way here but was
     * historically never read — a plain `.insert().values().returning()` ran
     * regardless, leaving the allowlist inert and a re-seed non-idempotent (it
     * crashes on the unique constraint instead of upserting). Parity target is
     * the old Sequelize incumbent's `bulkCreate(data, { updateOnDuplicate })`,
     * which resolves each conflicting row's SET values from ITS OWN inserted
     * row (`ON CONFLICT ... DO UPDATE SET col = EXCLUDED.col`) — `data` here
     * can be a bulk array, so the SET payload must reference `excluded.<col>`
     * rather than a literal value lifted from a single row (that would
     * overwrite every conflicting row with one row's values). No
     * `conflictTarget` → behaviour is byte-for-byte unchanged (plain insert).
     */
    protected executeInsert(data: LiteralObject | LiteralObject[], repositoryOptions?: LiteralObject): Promise<LiteralObject[]>;
    /**
     * Last line of defense (D2, defense-in-depth): a compiled `whereSql` of
     * `undefined` means the DSL where clause resolved to nothing — passing it
     * straight to `.where(undefined)` is drizzle-orm's spelling for "no WHERE
     * clause at all", which turns an UPDATE/DELETE into a full-table write.
     * The public repository guards (`update`/`updateAndIncrement`/`delete`
     * empty-where checks, ITEM 1) are the FIRST line of defense; this one
     * catches everything else that can reach here with no where compiled at
     * all — e.g. `updateById`/`deleteById` resolving an empty `findArguments`.
     * `allowNoWhere` is the ONLY escape hatch, threaded exclusively from the
     * `allRows: true` branches of the bulk write methods.
     */
    private assertWhereSqlPresent;
    protected executeUpdate(payload: LiteralObject, whereSql: unknown, repositoryOptions?: LiteralObject, allowNoWhere?: boolean): Promise<LiteralObject[]>;
    protected executeDelete(whereSql: unknown, repositoryOptions?: LiteralObject, allowNoWhere?: boolean): Promise<LiteralObject[]>;
    protected executeUpsert(data: LiteralObject, repositoryOptions?: LiteralObject): Promise<LiteralObject[]>;
    /**
     * F2 fix (ITEM 1): `onConflictDoUpdate`/`onConflictDoNothing` `{ target }`
     * MUST be real Drizzle `Column` object(s) — drizzle-orm rc.4's insert
     * builder does `config.target.map(it => escapeName(it.name))` internally,
     * and a plain string has no `.name`, so it explodes with a TypeError at
     * query-build time (`Cannot read properties of undefined (reading
     * 'replace')`). The generated seeder template has no `pgTable` symbol in
     * scope to reference actual columns, so it wires `conflictTarget` as
     * field-NAME strings (`['root']`, `['name']`) — the right format on the
     * wire, wrong format for Drizzle. Normalize ONCE, here, before the target
     * reaches Drizzle OR `resolveConflictTargetFieldNames` (which matches by
     * column IDENTITY — a string would never match and would silently escape
     * exclusion from the SET payload too). Column objects pass through
     * unchanged (upsert callers already pass columns); strings resolve via the
     * table's column map, using the same non-deprecated `getColumns` accessor
     * used elsewhere in this class.
     */
    private normalizeConflictTarget;
    private resolveConflictTargetColumn;
    /**
     * Resolves the JS-side property name(s) backing an ON CONFLICT target
     * column(s) — matched by column IDENTITY against the table's column
     * metadata, so `conflictTarget` MUST already be normalized (real `Column`
     * object(s), never field-name strings — see `normalizeConflictTarget`
     * above) by the time it reaches this method. Shared by both the upsert
     * (single row) and bulk-insert (array) conflict-update-set builders below.
     */
    private resolveConflictTargetFieldNames;
    /**
     * Shared allowlist/exclusion logic (extracted so `executeInsert` and
     * `executeUpsert` don't duplicate it): which field names are eligible for
     * the ON CONFLICT DO UPDATE SET payload.
     *
     * Default (no `conflictUpdateFields`): every column on `sampleRow` EXCEPT
     * `createdAt` and the conflict-target column(s) is written on conflict —
     * the F1 behaviour, broader than the Sequelize incumbent.
     *
     * With `conflictUpdateFields` (an explicit allowlist, parity with the old
     * Sequelize `updateOnDuplicate` option): the payload is restricted to
     * exactly those fields, still excluding `createdAt` and the conflict
     * target(s) even if the caller lists one of them by mistake — a seeder
     * re-run must never clobber columns a human is expected to own after the
     * initial seed (e.g. a bounded context's `boundedContextId`, which the
     * OLD Sequelize seeder deliberately left out of its allowlist).
     */
    private resolveConflictUpdateFieldNames;
    /**
     * Upsert (single row) SET payload — literal values lifted straight from
     * `data`, since there is exactly one row being written.
     */
    private buildUpsertConflictUpdateSet;
    /**
     * Bulk-insert SET payload — `data` can hold MULTIPLE rows, so a literal
     * value lifted from one sample row would overwrite every conflicting row
     * with that single row's values. Reference `excluded.<db column>` instead
     * (Postgres's per-row-correct spelling for "the value this specific row
     * tried to insert"), parity with the old Sequelize `updateOnDuplicate`
     * (`ON CONFLICT ... DO UPDATE SET col = EXCLUDED.col`).
     */
    private buildInsertConflictUpdateSet;
    /** Turns plain find arguments (`{ id: 'x' }`) into a DSL where tree (`{ id: { eq: 'x' } }`). */
    protected toEqWhere(findArguments: LiteralObject): WhereClause;
    /**
     * Maps a Postgres unique violation (code `23505`, surfaced through
     * `DrizzleQueryError.cause`) to a `ConflictException` carrying the SAME
     * translation payload the Sequelize repositories emit (D9) — preserving the
     * Aurora GraphQL error pipeline. Any other error is returned unchanged.
     */
    protected mapUniqueConstraintError(error: unknown): unknown;
    private toRqbFindConfig;
}
//# sourceMappingURL=drizzle-base.repository.d.ts.map