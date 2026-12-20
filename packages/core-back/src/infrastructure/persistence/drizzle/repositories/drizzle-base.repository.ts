import { ConflictException, InternalServerErrorException } from '@nestjs/common';
import { getColumns, sql, type SQL } from 'drizzle-orm';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { getTableConfig } from 'drizzle-orm/pg-core';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import {
  AggregationBlock,
  QueryStatement,
  WhereClause,
} from '../../../../domain/persistence/index.js';
import {
  AuditingSideEffectEvent,
  CQMetadata,
  LiteralObject,
} from '../../../../domain/types/index.js';
// Deep import to the leaf file, NEVER through the `modules/type-handlers` barrel (design D3): a
// barrel import here risks closing an import cycle whose only symptom is a boot-time DI crash
// (`paramtype undefined`) that a green `nest build` does not catch.
import { MaskedPropertyQueryExemption } from '../../../../modules/type-handlers/masked-properties/masked-property-exemption.js';
import { assertNoMaskedPropertyReferences } from '../../../../modules/type-handlers/masked-properties/masked-property-query.guard.js';
import { DrizzleAuditingAgent, RepositoryAuditing } from '../drizzle-auditing-agent.js';
import {
  DrizzleCriteria,
  DrizzleProcessedRelation,
  DrizzleQueryTranslation,
  DrizzleRelationJoin,
  DrizzleRelationsContext,
  DrizzleRqbWith,
  DrizzleTableLike,
} from '../drizzle.criteria.js';
import { assertRelationsDeclaredInFieldSchema } from './declared-relation-query.guard.js';

/** `RETURNING` alias of the inserted-vs-updated flag; stripped before rows leave the repository. */
export const INSERT_OUTCOME_FLAG = '__auditInserted';

/**
 * Minimal execution surface of a Drizzle database handle (or a transaction
 * handle — both expose the same API, which is what lets the tx thread through
 * `repositoryOptions` transparently). Kept structural so unit tests mock it
 * without a live Postgres.
 */
export interface DrizzleDatabaseLike {
  query: Record<
    string,
    {
      findMany: (config?: LiteralObject) => Promise<LiteralObject[]>;
    }
  >;
  $count: (table: unknown, whereSql?: unknown) => Promise<number>;
  select: (selection?: Record<string, unknown>) => any;
  insert: (table: unknown) => any;
  update: (table: unknown) => any;
  delete: (table: unknown) => any;
  transaction: (callback: (tx: DrizzleDatabaseLike) => Promise<unknown>) => Promise<unknown>;
}

/**
 * Shared plumbing of the two Drizzle repositories (base + catalyst): field
 * contract, connection resolution (transaction threading), DSL execution in two steps (core select
 * builder for the parent rows, RQB v2 for relation shaping), `.returning()` write paths, and the
 * `23505`→`ConflictException` mapping. It deliberately declares NO
 * `IRepository` method — each concrete repository implements its own flavor
 * (CQMetadata + mapper vs HandlerMeta + timestamps), mirroring the Sequelize
 * pair.
 */
export abstract class DrizzleRepositoryBase {
  /** Port-compat handle (`IRepository.repository`) — points to the pg-core table. */
  public repository: any;
  /** The Drizzle database handle (injected via `DRIZZLE_CONNECTION`). */
  public db!: DrizzleDatabaseLike;
  /** The pg-core table this repository persists. */
  public table!: DrizzleTableLike;
  /** Key of this table inside `db.query` (RQB v2 registry). */
  public queryKey!: string;
  /** RQB v2 relational config, needed to compile relation filters to SQL for `$count` and the core select builder. */
  public relationsContext?: DrizzleRelationsContext;
  /** Join descriptors for the core select builder (order-by-relation, aggregation). */
  public relationJoins: Record<string, DrizzleRelationJoin> = {};
  /** The single DSL→RQB v2 translation seam. */
  public criteria!: DrizzleCriteria;
  public aggregateName!: string;
  /** Auditing path identifier (defaults to `aggregateName` when unset). */
  public modelPath?: string;
  /**
   * The generated audit declaration. Present only on a repository of an entity whose YAML declares
   * `auditing.isActive: true`; its presence is what turns the audited write path on.
   */
  protected auditing?: RepositoryAuditing;
  /**
   * Generated declaration: at least one m2m pivot of this entity declares `auditing.isActive: true`.
   * The write then runs on a transaction (the caller's or its own) so the parent's hook can record
   * the pivot links on it, even when the entity itself is not audited; no record of the parent is
   * written in that case.
   */
  protected hasAuditedPivots = false;

  // ────────────────────────────────────────────────────────────────
  // connection resolution — transaction threading (D6)
  // ────────────────────────────────────────────────────────────────

  /**
   * Resolves the effective connection: the Drizzle `tx` handle traveling via
   * `repositoryOptions.transaction` (callback-scoped `db.transaction`) or the
   * base connection. The `IRepository` surface does not change — only what
   * travels inside `repositoryOptions` does.
   */
  protected getConnection(repositoryOptions?: LiteralObject): DrizzleDatabaseLike {
    return (repositoryOptions?.transaction as DrizzleDatabaseLike | undefined) ?? this.db;
  }

  // ────────────────────────────────────────────────────────────────
  // audited writes — one transaction for the change and its records (D1)
  // ────────────────────────────────────────────────────────────────

  /**
   * Runs a write method body. On a repository with neither `auditing` nor audited pivots it is a
   * plain call. Otherwise the body, the pre-read, the `*AggregateHook` (m2m link writes) and the audit records all
   * run on ONE transaction: the caller's when `options.transaction` is present (joined as is, never
   * a savepoint, so the caller cannot swallow an audit failure), otherwise one opened here. The
   * request context is read before any transaction opens, so an audited write outside a context
   * writes nothing.
   *
   * `work` receives the effective write options and `audit`, which records the rows on the
   * transaction (a no-op on a non-audited repository).
   */
  protected async runAuditedWrite<T>(
    options: LiteralObject | undefined,
    work: (
      options: LiteralObject | undefined,
      audit: (
        event: AuditingSideEffectEvent,
        rows: LiteralObject[],
        previousRows?: LiteralObject[],
      ) => Promise<void>,
    ) => Promise<T>,
  ): Promise<T> {
    const auditing = this.auditing;
    if (!auditing && !this.hasAuditedPivots) {
      return work(options, async () => undefined);
    }

    const identity = DrizzleAuditingAgent.readIdentity();
    const run = (effectiveOptions: LiteralObject | undefined): Promise<T> =>
      work(effectiveOptions, async (event, rows, previousRows) => {
        if (!auditing) return;
        await DrizzleAuditingAgent.registerSideEffect({
          auditing,
          identity,
          transaction: effectiveOptions?.transaction,
          event,
          modelPath: this.modelPath ?? this.aggregateName,
          modelName: this.aggregateName,
          columns: Object.keys(getColumns(this.table as never)),
          keyFields: this.resolvePrimaryKeyFields(),
          rows,
          previousRows,
        });
      });

    if (options?.transaction) {
      return run(options);
    }
    return this.db.transaction((tx) => run({ ...options, transaction: tx })) as Promise<T>;
  }

  /**
   * The metadata a pre-read of an audited write must carry so it runs on the write's transaction,
   * never on the base connection (a second connection while the transaction holds one is the
   * pool-starvation pattern). A non-audited repository keeps the caller's metadata untouched.
   */
  protected readMetaOnWriteTransaction<M extends { repositoryOptions?: LiteralObject }>(
    meta: M | undefined,
    writeOptions: LiteralObject | undefined,
  ): M | undefined {
    if (!this.auditing && !this.hasAuditedPivots) return meta;
    return Object.assign({}, meta, {
      repositoryOptions: { ...meta?.repositoryOptions, transaction: writeOptions?.transaction },
    });
  }

  /**
   * Records the m2m links an audited pivot gained or lost with its parent write, as `BULK_CREATED`
   * / `BULK_DELETED` records of the pivot aggregate. Called from the generated `*AggregateHook` of
   * the parent, whose `options` already carry the write's transaction.
   */
  protected async recordPivotLinks(
    pivot: {
      aggregateName: string;
      modelPath?: string;
      /** The physical columns of the pivot table. */
      columns: readonly string[];
      auditing: RepositoryAuditing;
    },
    event: AuditingSideEffectEvent.BULK_CREATED | AuditingSideEffectEvent.BULK_DELETED,
    links: LiteralObject[],
    options: LiteralObject | undefined,
  ): Promise<void> {
    if (!options?.transaction) {
      throw new InternalServerErrorException(
        `${this.constructor.name} records links of "${pivot.aggregateName}" outside a transaction`,
      );
    }

    await DrizzleAuditingAgent.registerSideEffect({
      auditing: pivot.auditing,
      identity: DrizzleAuditingAgent.readIdentity(),
      transaction: options.transaction,
      event,
      modelPath: pivot.modelPath ?? pivot.aggregateName,
      modelName: pivot.aggregateName,
      columns: pivot.columns,
      rows: links,
    });
  }

  // ────────────────────────────────────────────────────────────────
  // masked-property query guard (guard-masked-properties-in-query-dsl, D1)
  // ────────────────────────────────────────────────────────────────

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
  protected assertQueryAvoidsMaskedProperties(
    queryStatement?: QueryStatement,
    exemption?: MaskedPropertyQueryExemption,
  ): void {
    // FAIL CLOSED on a misconfigured repository. `aggregateName!: string` carries no runtime
    // default, so a subclass that never assigns it would hand `undefined` to the registry: the
    // lookup misses, the walk is skipped, and the aggregate is unguarded IN SILENCE. The static
    // contract test cannot catch that either — it derives its universe of aggregates from the
    // `this.aggregateName = '…'` assignments themselves, so a repository with no assignment is
    // simply absent from the audit. A loud boot-time-ish failure on the first query is the only
    // honest outcome: it is a wiring defect, never a caller's fault.
    if (typeof this.aggregateName !== 'string' || this.aggregateName.length === 0) {
      throw new Error(
        `${this.constructor.name} does not assign "this.aggregateName" in its constructor, so the ` +
          'masked-property query guard cannot resolve a schema for it and would leave it unguarded.',
      );
    }

    assertNoMaskedPropertyReferences(this.aggregateName, queryStatement, exemption);
  }

  // ────────────────────────────────────────────────────────────────
  // DSL execution — core select builder (step 1) + relation shaping (step 2)
  // ────────────────────────────────────────────────────────────────

  protected translateStatement(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): DrizzleQueryTranslation {
    // No cast: `DrizzleCriteria` implements the generic
    // `ICriteria<QueryStatement, DrizzleQueryTranslation>` port, so
    // `implements()` returns the rich translation descriptor directly.
    // The relations context (design D5) lets the criteria classify a scoped to-many `order`
    // dot-path; a connection with no relations registry passes `undefined` through unchanged.
    const relationsContext = this.resolveRelationsContext();

    // The one seam every statement crosses on its way to SQL, so no subclass hook can skip it.
    // It runs first: its 400 must win over the criteria's and Drizzle's 500s for the same
    // statement. Not part of the masked-property hooks on purpose — those can be overridden.
    assertRelationsDeclaredInFieldSchema(this.aggregateName, queryStatement, relationsContext);

    return this.criteria.implements(queryStatement, cQMetadata, relationsContext);
  }

  protected compileWhereSql(translation: DrizzleQueryTranslation): unknown {
    return this.criteria.whereToSql(this.table, translation.where, this.resolveRelationsContext());
  }

  /**
   * Resolves the RQB v2 relational context needed to compile relation-key
   * `where` filters (EXISTS-on-parent) OUTSIDE `db.query` — i.e. for `$count`
   * and the core select builder. Derived lazily from the connection's
   * processed relations registry (`db._.relations`, keyed by `queryKey` —
   * the same TablesRelationalConfig RQB itself consults) and cached; an
   * explicitly assigned `relationsContext` takes precedence. Returns
   * `undefined` when the connection carries no relations registry (plain
   * column filters compile fine without it).
   */
  protected resolveRelationsContext(): DrizzleRelationsContext | undefined {
    if (this.relationsContext) return this.relationsContext;

    const connection = this.db as unknown as {
      _?: { relations?: Record<string, { relations?: Record<string, unknown> }> };
    };
    const tablesRelations = connection?._?.relations;
    const tableRelations = tablesRelations?.[this.queryKey]?.relations;
    if (!tablesRelations || !tableRelations) return undefined;

    this.relationsContext = {
      tableRelations,
      tablesRelations: tablesRelations as Record<string, unknown>,
    };
    return this.relationsContext;
  }

  /**
   * Resolves the join descriptors the core select builder needs to compile
   * an order-by-relation-column or relation-column aggregation/groupBy
   * (`buildSelect`/`resolveColumn` in `DrizzleCriteria`).
   * `relationJoins` defaults to `{}` and nothing else populates it in
   * production: without this derivation any `order: [{ field: 'user.name' }]`
   * reaches `resolveColumn` with an empty map, which throws the opaque
   * `Unknown relation "user"...`. Mirrors `resolveRelationsContext()`: derives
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
   * The derivation loop + `assertJoinableRelations` run on EVERY call when
   * the relations registry is available (cheap — a handful of object
   * entries), NOT only on the first, cache-populating call: a warm cache must
   * not let a later to-MANY dot-path skip validation. Only the DERIVED JOIN
   * MAP itself is cached (assigned once, reused by reference after) — an explicit
   * assignment (unit tests wire fixtures this way, with no relations
   * registry present) still wins and skips derivation/assertion entirely.
   */
  protected resolveRelationJoins(
    translation: DrizzleQueryTranslation,
  ): Record<string, DrizzleRelationJoin> {
    const connection = this.db as unknown as {
      _?: { relations?: Record<string, { relations?: Record<string, DrizzleProcessedRelation> }> };
    };
    const tableRelations = connection?._?.relations?.[this.queryKey]?.relations;
    if (!tableRelations) return this.relationJoins;

    const derivedJoins: Record<string, DrizzleRelationJoin> = {};
    const toManyRelationNames = new Set<string>();
    // F5 D7 (task 2.3/2.4) — the needed-set `assertJoinableRelations` already
    // gates the to-MANY guard against; `assertSingleColumnJoin` must see the
    // SAME set, not every to-one relation the table happens to declare (see
    // that method's own doc for why an UNREFERENCED composite-FK relation
    // must never fail a query that never touches it).
    const neededRelationNames = new Set(this.criteria.collectNeededRelations(translation));

    for (const [relationName, relation] of Object.entries(tableRelations)) {
      if (relation.relationType === 'one') {
        if (neededRelationNames.has(relationName)) {
          this.assertSingleColumnJoin(relationName, relation);
        }
        derivedJoins[relationName] = {
          table: relation.targetTable,
          sourceColumn: relation.sourceColumns[0]._.column,
          targetColumn: relation.targetColumns[0]._.column,
        };
      } else {
        toManyRelationNames.add(relationName);
      }
    }

    this.assertJoinableRelations([...neededRelationNames], toManyRelationNames);

    if (Object.keys(this.relationJoins).length === 0) {
      this.relationJoins = derivedJoins;
    }
    return this.relationJoins;
  }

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
  private assertSingleColumnJoin(relationName: string, relation: DrizzleProcessedRelation): void {
    if (relation.sourceColumns.length === 1 && relation.targetColumns.length === 1) return;

    throw new InternalServerErrorException(
      `Cannot join the relation "${relationName}" on "${this.aggregateName}" — it has a ` +
        'composite (multi-column) foreign key, and the core select builder join only ' +
        'supports a SINGLE source/target column pair per to-ONE relation.',
    );
  }

  /**
   * Rejects, with a message naming the F1 limitation, any relation name a
   * translation's order/aggregation dot-paths need that resolves to a
   * to-MANY relation — the core select builder can only express a to-ONE
   * join (see `resolveRelationJoins`).
   */
  private assertJoinableRelations(
    neededRelationNames: string[],
    toManyRelationNames: Set<string>,
  ): void {
    const unjoinableRelationNames = neededRelationNames.filter((relationName) =>
      toManyRelationNames.has(relationName),
    );
    if (unjoinableRelationNames.length === 0) return;

    throw new InternalServerErrorException(
      `Cannot order/aggregate by the to-MANY relation(s) "${unjoinableRelationNames.join(
        ', ',
      )}" on "${this.aggregateName}" — the core select builder can only join to-ONE relations ` +
        '(a to-MANY join would duplicate the parent row per child, the documented F1 limitation). ' +
        'Filter or select through the relation instead of ordering/grouping by it.',
    );
  }

  /**
   * F5 D7 (task 2.1/2.2) — validates every relation name a `with`/`relations`
   * clause references, at EVERY nesting level, against the schema's
   * processed relations registry, BEFORE the clause reaches RQB v2's
   * `db.query...findMany` inside `attachRelations` (step 2), which passes
   * `translation.with` straight through with no existence check.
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
  private assertKnownRelationsInWith(withClause: DrizzleRqbWith | undefined): void {
    if (!withClause) return;
    const context = this.resolveRelationsContext();
    if (!context) return;

    this.assertKnownRelations(
      withClause,
      context.tableRelations as Record<string, DrizzleProcessedRelation>,
      context.tablesRelations as Record<
        string,
        { relations?: Record<string, DrizzleProcessedRelation> }
      >,
      this.aggregateName,
    );
  }

  private assertKnownRelations(
    withClause: DrizzleRqbWith,
    tableRelations: Record<string, DrizzleProcessedRelation> | undefined,
    tablesRelations: Record<string, { relations?: Record<string, DrizzleProcessedRelation> }>,
    parentLabel: string,
  ): void {
    if (!tableRelations) return;

    for (const [relationName, node] of Object.entries(withClause)) {
      const relation = tableRelations[relationName];
      if (!relation) {
        throw new InternalServerErrorException(
          `Unknown relation "${relationName}" requested on "${parentLabel}" — no such relation is ` +
            'declared in the schema. Check the `relations` DSL block for a typo or a stale field.',
        );
      }

      const nestedWith = node === true ? undefined : node.with;
      if (!nestedWith) continue;

      const nestedTableRelations = tablesRelations[relation.targetTableName]?.relations;
      this.assertKnownRelations(nestedWith, nestedTableRelations, tablesRelations, relationName);
    }
  }

  protected async executeFindMany(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<LiteralObject[]> {
    const translation = this.translateStatement(queryStatement, cQMetadata);
    const connection = this.getConnection(cQMetadata?.repositoryOptions);
    this.assertKnownRelationsInWith(translation.with);

    const rows = await (this.criteria.buildSelect(
      connection as never,
      this.table,
      this.resolveRelationJoins(translation),
      translation,
      this.compileWhereSql(translation),
    ) as unknown as Promise<LiteralObject[]>);
    const coercedRows = translation.aggregation
      ? this.coerceAggregationRows(rows, translation.aggregation)
      : rows;
    return this.attachRelations(coercedRows, translation.with, connection);
  }

  /**
   * Step 2 of a read: shapes the requested relations (`translation.with`) onto the FLAT parent rows
   * step 1 returned. A second, targeted RQB `findMany` keyed on the primary keys of those rows
   * only, so relations are never resolved for rows an offset or a limit discarded. The rows keep
   * the order step 1 returned: the loaded rows are matched back by key and RQB's own order is
   * ignored. `aggregation` never reaches here with relations: the DSL validator rejects the
   * combination, since an aggregated row has no row identity to shape onto.
   */
  private async attachRelations(
    rows: LiteralObject[],
    withClause: DrizzleRqbWith | undefined,
    connection: DrizzleDatabaseLike,
  ): Promise<LiteralObject[]> {
    if (!withClause || Object.keys(withClause).length === 0 || rows.length === 0) return rows;

    // Limitation (b) closed: the primary key is resolved from the table
    // METADATA (single-column .primaryKey() or table-level composite
    // primaryKey({ columns })), not assumed to be a column named `id` —
    // tables with a different or composite PK no longer silently skip the
    // relation shaping.
    const primaryKeyFields = this.resolvePrimaryKeyFields();
    if (primaryKeyFields.length === 0) return rows;

    const completeRows = rows.filter((row) =>
      primaryKeyFields.every((field) => row[field] !== undefined),
    );
    if (completeRows.length === 0) return rows;

    const relatedRows = await connection.query[this.queryKey].findMany({
      where: this.buildKeysFilter(primaryKeyFields, completeRows),
      with: withClause,
    });

    const keyOf = (row: LiteralObject): string =>
      JSON.stringify(primaryKeyFields.map((field) => row[field]));
    const relatedByKey = new Map(relatedRows.map((relatedRow) => [keyOf(relatedRow), relatedRow]));
    const relationNames = Object.keys(withClause);

    return rows.map((row) => {
      const relatedRow = relatedByKey.get(keyOf(row));
      if (!relatedRow) return row;

      const attached: LiteralObject = { ...row };
      for (const relationName of relationNames) {
        attached[relationName] = relatedRow[relationName];
      }
      return attached;
    });
  }

  /**
   * Step-2 filter selecting `rows` by primary key through ONE bind parameter per key column, so a
   * read without `limit` never nears the 65 535 parameters a Postgres Bind message carries (an
   * `IN` list binds one per row). A single-column key compiles to `pk = any($1)`, a composite key
   * to `(a, b) in (select * from unnest($1::t1[], $2::t2[]))`, where `unnest` has no comparison to
   * infer the array types from. Every value is bound; identifiers and column types come from the
   * table metadata only.
   */
  private buildKeysFilter(primaryKeyFields: string[], rows: LiteralObject[]): LiteralObject {
    const columns = getColumns(this.table as never) as Record<string, { getSQLType: () => string }>;
    const keysOf = (field: string): unknown[] => rows.map((row) => row[field]);

    if (primaryKeyFields.length === 1) {
      const [field] = primaryKeyFields;
      return {
        RAW: (table: Record<string, unknown>) =>
          sql`${table[field]} = any(${sql.param(keysOf(field))})`,
      };
    }

    return {
      RAW: (table: Record<string, unknown>) => {
        const keyColumns = sql.join(
          primaryKeyFields.map((field) => sql`${table[field]}`),
          sql`, `,
        );
        const keyArrays = sql.join(
          primaryKeyFields.map(
            (field) => sql`${sql.param(keysOf(field))}::${sql.raw(columns[field].getSQLType())}[]`,
          ),
          sql`, `,
        );
        return sql`(${keyColumns}) in (select * from unnest(${keyArrays}))`;
      },
    };
  }

  /**
   * Resolves the JS property name(s) of this table's primary key from its
   * metadata, via the NON-deprecated accessors (`getColumns` — rc.4
   * deprecates `getTableColumns`; `getTableConfig` for table-level composite
   * keys). Composite PK config holds column COPIES, so matching is by DB
   * column name, not object identity.
   */
  protected resolvePrimaryKeyFields(): string[] {
    const columns = getColumns(this.table as never) as Record<
      string,
      { name: string; primary?: boolean }
    >;

    const singleColumnPk = Object.entries(columns)
      .filter(([, column]) => column.primary)
      .map(([field]) => field);
    if (singleColumnPk.length > 0) return singleColumnPk;

    const config = getTableConfig(this.table as never);
    const compositePkDbNames = new Set(
      (config.primaryKeys ?? []).flatMap((pk) => pk.columns.map((column) => column.name)),
    );

    return Object.entries(columns)
      .filter(([, column]) => compositePkDbNames.has(column.name))
      .map(([field]) => field);
  }

  protected async executeFindFirst(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<LiteralObject | null> {
    const translation = this.translateStatement(queryStatement, cQMetadata);
    const connection = this.getConnection(cQMetadata?.repositoryOptions);
    this.assertKnownRelationsInWith(translation.with);

    const rows = await (this.criteria.buildSelect(
      connection as never,
      this.table,
      this.resolveRelationJoins(translation),
      { ...translation, limit: 1 },
      this.compileWhereSql(translation),
    ) as unknown as Promise<LiteralObject[]>);
    const coercedRows = translation.aggregation
      ? this.coerceAggregationRows(rows, translation.aggregation)
      : rows;
    const [row] = await this.attachRelations(coercedRows, translation.with, connection);
    return row ?? null;
  }

  protected async executeCount(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<number> {
    const translation = this.translateStatement(queryStatement, cQMetadata);
    const connection = this.getConnection(cQMetadata?.repositoryOptions);

    // $count runs over the PARENT table only: relation filters compile to
    // EXISTS, so joins can never inflate the total (distinct semantics of
    // Sequelize's findAndCountAll preserved by construction).
    return connection.$count(this.table, this.compileWhereSql(translation));
  }

  protected async executeAggregate(
    fn: 'count' | 'sum' | 'max' | 'min' | 'avg',
    column: string,
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): Promise<number> {
    // `order`/`limit`/`offset` are meaningless on this synthesized single-row
    // aggregate statement — a carried `limit`/`offset` mis-windows the single
    // aggregate row, and a carried `order` on a non-grouped aggregate is a SQL
    // error. Sequelize's max/min/sum ignore them too (parity).
    const statement: QueryStatement = {
      ...lodash.omit(queryStatement, ['order', 'limit', 'offset', 'relations']),
      aggregation: { fields: [{ fn, field: column, as: 'value' }] },
    };

    // The `column` argument travels OUTSIDE the statement, so the compose hook that already ran
    // never saw it — it inspected a statement whose `aggregation` this line then overwrites. The
    // guard therefore runs a second time here, on the statement that ACTUALLY executes, and before
    // any SQL is built. Measured cost of not doing it: `max('token')` resolved with the raw stored
    // value reaching `coerceAggregateNumber`, hidden only by `Number(...)` yielding NaN.
    this.assertQueryAvoidsMaskedProperties(statement, exemption);
    const translation = this.translateStatement(statement, cQMetadata);
    const connection = this.getConnection(cQMetadata?.repositoryOptions);

    const rows = await (this.criteria.buildSelect(
      connection as never,
      this.table,
      this.resolveRelationJoins(translation),
      translation,
      this.compileWhereSql(translation),
    ) as unknown as Promise<{ value: unknown }[]>);

    return this.coerceAggregateNumber(rows[0]?.value);
  }

  /**
   * node-postgres returns SQL aggregates (sum/avg, and max/min on numeric
   * columns) as STRINGS over the wire, never a JS number — coerce explicitly.
   * `null`/`undefined` (an aggregate over an empty result set) is preserved
   * as-is rather than coerced (`Number(null)` silently becomes `0`).
   */
  private coerceAggregateNumber(value: unknown): number {
    return value === null || value === undefined ? (value as unknown as number) : Number(value);
  }

  /**
   * F5 D7 (task 2.5/2.6) — closes F1 limitation (c): `coerceAggregateNumber`
   * above only ran on `executeAggregate`'s single synthesized row (the
   * port's `max`/`min`/`sum`). A caller-composed `aggregation` block WITH
   * `groupBy` (the general DSL aggregation path — e.g. a reporting cube's
   * grouped stat) returns MULTIPLE rows from the core select builder, each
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
  private coerceAggregationRows(
    rows: LiteralObject[],
    aggregation: AggregationBlock,
  ): LiteralObject[] {
    const aggregateKeys = aggregation.fields.map(
      (field) => field.as ?? `${field.fn}_${field.field}`,
    );

    return rows.map((row) => {
      const coerced: LiteralObject = { ...row };
      for (const key of aggregateKeys) {
        coerced[key] = this.coerceAggregateFieldValue(coerced[key]);
      }
      return coerced;
    });
  }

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
  private coerceAggregateFieldValue(value: unknown): unknown {
    if (typeof value !== 'string' || value === '') return value;
    const numeric = Number(value);
    return Number.isNaN(numeric) ? value : numeric;
  }

  // ────────────────────────────────────────────────────────────────
  // write paths — explicit .returning() (D7)
  // ────────────────────────────────────────────────────────────────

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
  protected async executeInsert(
    data: LiteralObject | LiteralObject[],
    repositoryOptions?: LiteralObject,
  ): Promise<LiteralObject[]> {
    const { inserted, updated } = await this.executeInsertWithOutcome(data, repositoryOptions);
    return [...inserted, ...updated];
  }

  /**
   * {@link executeInsert} that tells apart the rows the statement INSERTED from the rows an
   * `ON CONFLICT DO UPDATE` really UPDATED. The update fires only when one of its fields differs
   * (see `buildConflictUpdateGuard`), so a re-run with identical values returns nothing. The
   * inserted flag is a `RETURNING` column of that path only and never reaches the caller.
   */
  protected async executeInsertWithOutcome(
    data: LiteralObject | LiteralObject[],
    repositoryOptions?: LiteralObject,
  ): Promise<{ inserted: LiteralObject[]; updated: LiteralObject[] }> {
    const connection = this.getConnection(repositoryOptions);
    const rawConflictTarget = repositoryOptions?.conflictTarget;

    try {
      const builder = connection.insert(this.table).values(data);

      if (rawConflictTarget === undefined) {
        return { inserted: await builder.returning(), updated: [] };
      }

      const conflictTarget = this.normalizeConflictTarget(rawConflictTarget);

      const conflictUpdateSet = this.buildInsertConflictUpdateSet(
        data,
        conflictTarget,
        repositoryOptions?.conflictUpdateFields as string[] | undefined,
      );

      if (Object.keys(conflictUpdateSet).length === 0) {
        return {
          inserted: await builder.onConflictDoNothing({ target: conflictTarget }).returning(),
          updated: [],
        };
      }

      const rows = (await builder
        .onConflictDoUpdate({
          target: conflictTarget,
          set: conflictUpdateSet,
          setWhere: this.buildConflictUpdateGuard(Object.keys(conflictUpdateSet)),
        })
        .returning({
          ...(getColumns(this.table as never) as Record<string, unknown>),
          [INSERT_OUTCOME_FLAG]: sql<boolean>`(xmax = 0)`,
        })) as LiteralObject[];

      const outcome = { inserted: [] as LiteralObject[], updated: [] as LiteralObject[] };
      for (const { [INSERT_OUTCOME_FLAG]: wasInserted, ...model } of rows) {
        (wasInserted ? outcome.inserted : outcome.updated).push(model);
      }
      return outcome;
    } catch (error) {
      throw this.mapUniqueConstraintError(error);
    }
  }

  /**
   * `WHERE` of an `ON CONFLICT DO UPDATE`: the row is rewritten only when at least one update
   * field differs from the proposed one, so a seeder re-run writes (and returns) nothing for
   * unchanged rows. `updatedAt` is left out of the comparison: every write refreshes it, so
   * comparing it would make every row look changed. `undefined` (no `WHERE`) when no field is
   * left to compare. A plain `json` column is compared as `jsonb`: Postgres has no equality
   * operator for `json`, so the row comparison would fail the whole statement.
   */
  private buildConflictUpdateGuard(updateFieldNames: string[]): SQL | undefined {
    const columns = getColumns(this.table as never) as Record<
      string,
      { name: string; getSQLType(): string }
    >;
    const tableName = getTableConfig(this.table as never).name;
    const compared = updateFieldNames.filter(
      (fieldName) => fieldName !== 'updatedAt' && columns[fieldName],
    );
    if (compared.length === 0) return undefined;

    const cast = (fieldName: string) =>
      columns[fieldName].getSQLType() === 'json' ? '::jsonb' : '';
    const current = compared.map(
      (fieldName) => `"${tableName}"."${columns[fieldName].name}"${cast(fieldName)}`,
    );
    const proposed = compared.map(
      (fieldName) => `excluded."${columns[fieldName].name}"${cast(fieldName)}`,
    );
    return sql.raw(`(${current.join(', ')}) IS DISTINCT FROM (${proposed.join(', ')})`);
  }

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
  private assertWhereSqlPresent(whereSql: unknown, allowNoWhere: boolean, operation: string): void {
    if (whereSql === undefined && !allowNoWhere) {
      throw new InternalServerErrorException(
        `Refusing to run a ${operation} without a WHERE clause — this would affect every row in the table`,
      );
    }
  }

  protected async executeUpdate(
    payload: LiteralObject,
    whereSql: unknown,
    repositoryOptions?: LiteralObject,
    allowNoWhere = false,
  ): Promise<LiteralObject[]> {
    this.assertWhereSqlPresent(whereSql, allowNoWhere, 'UPDATE');

    const connection = this.getConnection(repositoryOptions);
    try {
      return await connection.update(this.table).set(payload).where(whereSql).returning();
    } catch (error) {
      throw this.mapUniqueConstraintError(error);
    }
  }

  protected async executeDelete(
    whereSql: unknown,
    repositoryOptions?: LiteralObject,
    allowNoWhere = false,
  ): Promise<LiteralObject[]> {
    this.assertWhereSqlPresent(whereSql, allowNoWhere, 'DELETE');

    const connection = this.getConnection(repositoryOptions);
    return connection.delete(this.table).where(whereSql).returning();
  }

  protected async executeUpsert(
    data: LiteralObject,
    repositoryOptions?: LiteralObject,
  ): Promise<LiteralObject[]> {
    const connection = this.getConnection(repositoryOptions);
    const rawConflictTarget =
      repositoryOptions?.conflictTarget ?? (this.table as Record<string, unknown>).id;
    const conflictTarget = this.normalizeConflictTarget(rawConflictTarget);

    // the INSERT branch keeps the full `data` (including createdAt and the
    // conflict-target column); the UPDATE branch (ON CONFLICT DO UPDATE SET)
    // must exclude both — rewriting the conflict-target column on a
    // conflicting row is pointless (it can never change), and rewriting
    // createdAt would overwrite the existing row's original creation stamp.
    const conflictUpdateSet = this.buildUpsertConflictUpdateSet(
      data,
      conflictTarget,
      repositoryOptions?.conflictUpdateFields as string[] | undefined,
    );

    try {
      const builder = connection.insert(this.table).values(data);

      // an allowlist that names only excluded fields (the conflict target
      // and/or createdAt) computes an EMPTY set — `onConflictDoUpdate` with
      // `set: {}` is a Postgres syntax error, so fall back to
      // `onConflictDoNothing` instead of emitting an invalid SET clause.
      if (Object.keys(conflictUpdateSet).length === 0) {
        return await builder.onConflictDoNothing({ target: conflictTarget }).returning();
      }

      return await builder
        .onConflictDoUpdate({
          target: conflictTarget,
          set: conflictUpdateSet,
          setWhere: this.buildConflictUpdateGuard(Object.keys(conflictUpdateSet)),
        })
        .returning();
    } catch (error) {
      throw this.mapUniqueConstraintError(error);
    }
  }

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
  private normalizeConflictTarget(conflictTarget: unknown): unknown {
    if (Array.isArray(conflictTarget)) {
      return conflictTarget.map((target) => this.resolveConflictTargetColumn(target));
    }
    return this.resolveConflictTargetColumn(conflictTarget);
  }

  private resolveConflictTargetColumn(target: unknown): unknown {
    if (typeof target !== 'string') return target;

    const columns = getColumns(this.table as never) as Record<string, unknown>;
    const column = columns[target];
    if (!column) {
      throw new InternalServerErrorException(
        `conflictTarget field "${target}" does not resolve to a column on "${this.aggregateName}"`,
      );
    }
    return column;
  }

  /**
   * Resolves the JS-side property name(s) backing an ON CONFLICT target
   * column(s) — matched by column IDENTITY against the table's column
   * metadata, so `conflictTarget` MUST already be normalized (real `Column`
   * object(s), never field-name strings — see `normalizeConflictTarget`
   * above) by the time it reaches this method. Shared by both the upsert
   * (single row) and bulk-insert (array) conflict-update-set builders below.
   */
  private resolveConflictTargetFieldNames(conflictTarget: unknown): string[] {
    const targets = Array.isArray(conflictTarget) ? conflictTarget : [conflictTarget];
    const columns = getColumns(this.table as never);
    return Object.entries(columns)
      .filter(([, column]) => targets.includes(column))
      .map(([fieldName]) => fieldName);
  }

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
  private resolveConflictUpdateFieldNames(
    sampleRow: LiteralObject,
    conflictTarget: unknown,
    conflictUpdateFields?: string[],
  ): string[] {
    const conflictFieldNames = this.resolveConflictTargetFieldNames(conflictTarget);
    const candidateFields = conflictUpdateFields ?? Object.keys(sampleRow);
    return candidateFields.filter(
      (fieldName) =>
        fieldName !== 'createdAt' &&
        !conflictFieldNames.includes(fieldName) &&
        fieldName in sampleRow,
    );
  }

  /**
   * Upsert (single row) SET payload — literal values lifted straight from
   * `data`, since there is exactly one row being written.
   */
  private buildUpsertConflictUpdateSet(
    data: LiteralObject,
    conflictTarget: unknown,
    conflictUpdateFields?: string[],
  ): LiteralObject {
    const fieldNames = this.resolveConflictUpdateFieldNames(
      data,
      conflictTarget,
      conflictUpdateFields,
    );
    const updateSet: LiteralObject = {};
    for (const fieldName of fieldNames) {
      updateSet[fieldName] = data[fieldName];
    }
    return updateSet;
  }

  /**
   * Bulk-insert SET payload — `data` can hold MULTIPLE rows, so a literal
   * value lifted from one sample row would overwrite every conflicting row
   * with that single row's values. Reference `excluded.<db column>` instead
   * (Postgres's per-row-correct spelling for "the value this specific row
   * tried to insert"), parity with the old Sequelize `updateOnDuplicate`
   * (`ON CONFLICT ... DO UPDATE SET col = EXCLUDED.col`).
   */
  private buildInsertConflictUpdateSet(
    data: LiteralObject | LiteralObject[],
    conflictTarget: unknown,
    conflictUpdateFields?: string[],
  ): LiteralObject {
    const sampleRow = Array.isArray(data) ? (data[0] ?? {}) : data;
    const fieldNames = this.resolveConflictUpdateFieldNames(
      sampleRow,
      conflictTarget,
      conflictUpdateFields,
    );
    const columns = getColumns(this.table as never) as Record<string, { name: string }>;

    const updateSet: LiteralObject = {};
    for (const fieldName of fieldNames) {
      // ITEM 2 (theoretical, both judges): a field present on the sample row
      // (or a mis-declared conflictUpdateFields allowlist entry) that is NOT
      // a physical column has no entry here — skip it instead of exploding
      // on `columns[fieldName].name` of `undefined`.
      const column = columns[fieldName];
      if (!column) continue;
      updateSet[fieldName] = sql.raw(`excluded."${column.name}"`);
    }
    return updateSet;
  }

  // ────────────────────────────────────────────────────────────────
  // helpers
  // ────────────────────────────────────────────────────────────────

  /**
   * Statement of every by-id read (findById and the pre-reads of updateById / deleteById): the id
   * filter ANDed with the caller's constraint, minus its `aggregation`. An aggregation replaces the
   * SELECT list, so it would let the caller choose the values of the row read (`max(name) AS id`)
   * and, over zero rows, turn "not found" into one row of NULLs.
   */
  protected composeByIdStatement(
    byIdWhere: QueryStatement['where'],
    constraint?: QueryStatement,
  ): QueryStatement {
    return this.criteria.mergeQueryConstraintStatement(
      { where: byIdWhere },
      lodash.omit(constraint ?? {}, 'aggregation'),
    );
  }

  /** Turns plain find arguments (`{ id: 'x' }`) into a DSL where tree (`{ id: { eq: 'x' } }`). */
  protected toEqWhere(findArguments: LiteralObject): WhereClause {
    return Object.entries(findArguments).reduce<LiteralObject>((where, [field, value]) => {
      where[field] = { eq: value };
      return where;
    }, {}) as WhereClause;
  }

  /**
   * Maps a Postgres unique violation (code `23505`, surfaced through
   * `DrizzleQueryError.cause`) to a `ConflictException` carrying the SAME
   * translation payload the Sequelize repositories emit (D9) — preserving the
   * Aurora GraphQL error pipeline. Any other error is returned unchanged.
   */
  protected mapUniqueConstraintError(error: unknown): unknown {
    const cause = error instanceof DrizzleQueryError ? (error.cause as LiteralObject) : undefined;

    if (cause?.code === '23505') {
      // pg detail format: `Key (field)=(value) already exists.`
      const detailMatch = /Key \((.+?)\)=\((.+?)\)/.exec(String(cause.detail ?? ''));
      return new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        // NEVER copy the driver error message: DrizzleQueryError.message embeds
        // the full parametrized SQL text + bound params, and this payload
        // reaches clients through the GraphQL error pipeline. The client-facing
        // detail travels in `translation` + `params`, like the Sequelize path.
        message: 'Unique constraint violation',
        translation: 'Errors.UniqueConstraint',
        params: {
          field: detailMatch?.[1],
          value: detailMatch?.[2],
        },
      });
    }

    return error;
  }
}
