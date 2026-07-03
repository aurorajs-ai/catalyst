import { ConflictException, InternalServerErrorException } from '@nestjs/common';
import { getTableColumns } from 'drizzle-orm';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { omit } from 'lodash';
import {
  AuditingRunner,
  AuroraQueryStatement,
  AuroraWhereClause,
  QueryStatement,
} from '../../../../domain/persistence';
import { CQMetadata, LiteralObject } from '../../../../domain/types';
import {
  DrizzleCoreFallbackTranslation,
  DrizzleCriteria,
  DrizzleQueryTranslation,
  DrizzleRelationJoin,
  DrizzleRelationsContext,
  DrizzleRqbWith,
  DrizzleTableLike,
} from '../drizzle.criteria';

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
      findFirst: (config?: LiteralObject) => Promise<LiteralObject | null | undefined>;
    }
  >;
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
export abstract class DrizzleRepositoryBase {
  /** Port-compat handle (`IRepository.repository`) — points to the pg-core table. */
  public repository: any;
  /** The Drizzle database handle (injected via `DRIZZLE_CONNECTION`). */
  public db!: DrizzleDatabaseLike;
  /** The pg-core table this repository persists. */
  public table!: DrizzleTableLike;
  /** Key of this table inside `db.query` (RQB v2 registry). */
  public queryKey!: string;
  /** RQB v2 relational config, needed to compile relation filters to SQL for `$count`/core builder. */
  public relationsContext?: DrizzleRelationsContext;
  /** Join descriptors for the core-builder fallback (order-by-relation, aggregation). */
  public relationJoins: Record<string, DrizzleRelationJoin> = {};
  /** The single DSL→RQB v2 translation seam. */
  public criteria!: DrizzleCriteria;
  public aggregateName!: string;
  /** Auditing path identifier (defaults to `aggregateName` when unset). */
  public modelPath?: string;
  public auditingRunner!: AuditingRunner;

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
  // DSL execution — RQB v2 with core-builder fallback
  // ────────────────────────────────────────────────────────────────

  protected translateStatement(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): DrizzleQueryTranslation {
    return this.criteria.implements(queryStatement, cQMetadata) as DrizzleQueryTranslation;
  }

  protected compileWhereSql(translation: DrizzleQueryTranslation): unknown {
    return this.criteria.whereToSql(this.table, translation.where, this.relationsContext);
  }

  protected async executeFindMany(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<LiteralObject[]> {
    const translation = this.translateStatement(queryStatement, cQMetadata);
    const connection = this.getConnection(cQMetadata?.repositoryOptions);

    if (translation.engine === 'core') {
      const rows = await (this.criteria.buildCoreFallbackSelect(
        connection as never,
        this.table,
        this.relationJoins,
        translation,
        this.compileWhereSql(translation),
      ) as unknown as Promise<LiteralObject[]>);
      return this.attachRelations(rows, translation.with, connection);
    }

    return connection.query[this.queryKey].findMany(this.toRqbFindConfig(translation));
  }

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
  private async attachRelations(
    rows: LiteralObject[],
    withClause: DrizzleRqbWith | undefined,
    connection: DrizzleDatabaseLike,
  ): Promise<LiteralObject[]> {
    if (!withClause || Object.keys(withClause).length === 0 || rows.length === 0) return rows;

    const ids = rows.map((row) => row.id).filter((id) => id !== undefined);
    if (ids.length === 0) return rows;

    const relatedRows = await connection.query[this.queryKey].findMany({
      where: { id: { in: ids } },
      with: withClause,
    });
    const relatedById = new Map(relatedRows.map((relatedRow) => [relatedRow.id, relatedRow]));
    const relationNames = Object.keys(withClause);

    return rows.map((row) => {
      const relatedRow = relatedById.get(row.id);
      if (!relatedRow) return row;

      const attached: LiteralObject = { ...row };
      for (const relationName of relationNames) {
        attached[relationName] = relatedRow[relationName];
      }
      return attached;
    });
  }

  protected async executeFindFirst(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<LiteralObject | null> {
    const translation = this.translateStatement(queryStatement, cQMetadata);
    const connection = this.getConnection(cQMetadata?.repositoryOptions);

    if (translation.engine === 'core') {
      // Same core-fallback path as `executeFindMany` (order-by-relation /
      // aggregation cannot be expressed by `db.query`), narrowed to
      // limit-1 semantics: `toRqbFindConfig` throws for `engine: 'core'`
      // translations, so `findFirst` cannot fall through to the RQB branch.
      const rows = await (this.criteria.buildCoreFallbackSelect(
        connection as never,
        this.table,
        this.relationJoins,
        { ...translation, limit: 1 },
        this.compileWhereSql(translation),
      ) as unknown as Promise<LiteralObject[]>);
      const [row] = await this.attachRelations(rows, translation.with, connection);
      return row ?? null;
    }

    const row = await connection.query[this.queryKey].findFirst(this.toRqbFindConfig(translation));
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
  ): Promise<number> {
    // `order`/`limit`/`offset` are meaningless on this synthesized single-row
    // aggregate statement — a carried `limit`/`offset` mis-windows the single
    // aggregate row, and a carried `order` on a non-grouped aggregate is a SQL
    // error. Sequelize's max/min/sum ignore them too (parity).
    const statement: AuroraQueryStatement = {
      ...omit(queryStatement as AuroraQueryStatement, ['order', 'limit', 'offset']),
      aggregation: { fields: [{ fn, field: column, as: 'value' }] },
    };
    const translation = this.translateStatement(
      statement,
      cQMetadata,
    ) as DrizzleCoreFallbackTranslation;
    const connection = this.getConnection(cQMetadata?.repositoryOptions);

    const rows = await (this.criteria.buildCoreFallbackSelect(
      connection as never,
      this.table,
      this.relationJoins,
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

  // ────────────────────────────────────────────────────────────────
  // write paths — explicit .returning() (D7)
  // ────────────────────────────────────────────────────────────────

  protected async executeInsert(
    data: LiteralObject | LiteralObject[],
    repositoryOptions?: LiteralObject,
  ): Promise<LiteralObject[]> {
    const connection = this.getConnection(repositoryOptions);
    try {
      return await connection.insert(this.table).values(data).returning();
    } catch (error) {
      throw this.mapUniqueConstraintError(error);
    }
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
    const conflictTarget =
      repositoryOptions?.conflictTarget ?? (this.table as Record<string, unknown>).id;

    // the INSERT branch keeps the full `data` (including createdAt and the
    // conflict-target column); the UPDATE branch (ON CONFLICT DO UPDATE SET)
    // must exclude both — rewriting the conflict-target column on a
    // conflicting row is pointless (it can never change), and rewriting
    // createdAt would overwrite the existing row's original creation stamp.
    const conflictUpdateSet = this.omitUpsertConflictFields(data, conflictTarget);

    try {
      return await connection
        .insert(this.table)
        .values(data)
        .onConflictDoUpdate({ target: conflictTarget, set: conflictUpdateSet })
        .returning();
    } catch (error) {
      throw this.mapUniqueConstraintError(error);
    }
  }

  /**
   * Resolves the JS-side property name(s) backing the upsert conflict
   * target column(s) — `onConflictDoUpdate({ target })` receives Drizzle
   * `Column` object(s), not field names, so the match is by column identity
   * against `getTableColumns(this.table)`.
   */
  private omitUpsertConflictFields(data: LiteralObject, conflictTarget: unknown): LiteralObject {
    const targets = Array.isArray(conflictTarget) ? conflictTarget : [conflictTarget];
    const columns = getTableColumns(this.table as never);
    const conflictFieldNames = Object.entries(columns)
      .filter(([, column]) => targets.includes(column))
      .map(([fieldName]) => fieldName);

    const updateSet: LiteralObject = { ...data };
    delete updateSet.createdAt;
    for (const fieldName of conflictFieldNames) {
      delete updateSet[fieldName];
    }
    return updateSet;
  }

  // ────────────────────────────────────────────────────────────────
  // helpers
  // ────────────────────────────────────────────────────────────────

  /** Turns plain find arguments (`{ id: 'x' }`) into a DSL where tree (`{ id: { eq: 'x' } }`). */
  protected toEqWhere(findArguments: LiteralObject): AuroraWhereClause {
    return Object.entries(findArguments).reduce<LiteralObject>((where, [field, value]) => {
      where[field] = { eq: value };
      return where;
    }, {}) as AuroraWhereClause;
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

  private toRqbFindConfig(translation: DrizzleQueryTranslation): LiteralObject {
    if (translation.engine === 'core') {
      throw new Error('Core-fallback translations cannot be executed through db.query');
    }

    const config: LiteralObject = {};
    if (translation.where !== undefined) config.where = translation.where;
    if (translation.with !== undefined) config.with = translation.with;
    if (translation.orderBy !== undefined) config.orderBy = translation.orderBy;
    if (translation.limit !== undefined) config.limit = translation.limit;
    if (translation.offset !== undefined) config.offset = translation.offset;
    return config;
  }
}
