import { InternalServerErrorException } from '@nestjs/common';
import dayjs from 'dayjs';
// dayjs ships no `exports` map, so `nodenext` needs each plugin's real file extension.
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import {
  aliasedTable,
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  getColumns,
  getTableAsAliasSQL,
  max,
  min,
  relationsFilterToSQL,
  relationToSQL,
  SQL,
  sql,
  sum,
} from 'drizzle-orm';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import {
  AggregateFunction,
  AggregationBlock,
  CQMetadata,
  DateTime,
  ICriteria,
  LOGICAL_OPERATOR,
  OrderClause,
  QueryDslValidator,
  QueryStatement,
  RelationNode,
  RelationsBlock,
  WHERE_OPERATOR,
  WhereClause,
  WhereLeaf,
} from '../../../domain/index.js';

dayjs.extend(utc);
dayjs.extend(timezone);

/** RQB v2 `where` shape produced by the translation — Aurora operator keys renamed. */
export type DrizzleRqbWhere = Record<string, unknown>;

/** RQB v2 `with` (relations) shape produced by the translation. */
export type DrizzleRqbWith = Record<
  string,
  | true
  | {
      where?: DrizzleRqbWhere;
      orderBy?: Record<string, 'asc' | 'desc'>;
      limit?: number;
      offset?: number;
      with?: DrizzleRqbWith;
    }
>;

/**
 * The one translation every read compiles from: the filter and the relations shape in RQB v2
 * syntax (`with` feeds step 2, `attachRelations`), plus the classified `order` and the aggregation
 * the core select builder compiles in step 1.
 */
export interface DrizzleQueryTranslation {
  where?: DrizzleRqbWhere;
  with?: DrizzleRqbWith;
  orderPlans?: OrderClausePlan[];
  aggregation?: AggregationBlock;
  limit?: number;
  offset?: number;
}

/**
 * A Drizzle pg-core table (or any object exposing its columns as properties).
 * Typed as `object` rather than `Record<string, unknown>` because
 * `PgTableWithColumns` has no index signature — the seam still needs dynamic
 * (bracket-notation) column lookups by field name, done via a narrow internal
 * cast at the point of use.
 */
export type DrizzleTableLike = object;

/** A relation join descriptor supplied by the caller (repository) for the core select builder. */
export interface DrizzleRelationJoin {
  table: DrizzleTableLike;
  sourceColumn: unknown;
  targetColumn: unknown;
}

export interface DrizzleRelationColumn {
  _: { column: unknown };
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
  /** `RelationsBuilderColumn` wrappers; the real table column is `_.column`. */
  sourceColumns: DrizzleRelationColumn[];
  targetColumns: DrizzleRelationColumn[];
  targetTable: DrizzleTableLike;
  /** Schema key of the target table — needed to walk NESTED relation validation one level down (`assertKnownRelations`). */
  targetTableName: string;
  /**
   * Present ONLY on a many-to-many relation compiled through a pivot table
   * (`r.many.x().through(...)`). `relationToSQL` needs the pivot table as a fourth argument the
   * scoped-order builder never supplies — `classifyOrderClause` rejects a dot-path that crosses one
   * instead of compiling a join with a dropped pivot condition.
   */
  throughTable?: DrizzleTableLike;
}

/**
 * The RQB v2 relational config a repository holds so relation filters
 * (EXISTS-on-parent) can be compiled to SQL outside `db.query` — i.e. for
 * `$count` and the core select builder. Both values come from the
 * `defineRelations(...)` output: `relationsConfig[key].relations` and the
 * config object itself.
 */
export interface DrizzleRelationsContext {
  tableRelations: Record<string, unknown>;
  tablesRelations: Record<string, unknown>;
}

/**
 * Minimal shape of Drizzle's chainable core select builder that `buildSelect`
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
 * Aurora where-leaf operators renamed to their RQB v2 `RelationsFieldFilter`
 * equivalent (identity-like rename). Special cases handled in
 * `translateWhereLeaf`: `isNull: false` → `isNotNull: true`, and `between`
 * (absent from the RQB leaf grammar) decomposed to `gte` + `lte`.
 */
const WHERE_OPERATOR_TO_RQB: Record<string, string> = {
  [WHERE_OPERATOR.I_LIKE]: 'ilike',
  [WHERE_OPERATOR.EQ]: 'eq',
  [WHERE_OPERATOR.NE]: 'ne',
  [WHERE_OPERATOR.GT]: 'gt',
  [WHERE_OPERATOR.GTE]: 'gte',
  [WHERE_OPERATOR.LT]: 'lt',
  [WHERE_OPERATOR.LTE]: 'lte',
  [WHERE_OPERATOR.IN]: 'in',
  [WHERE_OPERATOR.NOT_IN]: 'notIn',
  [WHERE_OPERATOR.CONTAINS]: 'arrayContains',
  [WHERE_OPERATOR.OVERLAP]: 'arrayOverlaps',
};

/**
 * Aurora logical connectors renamed to RQB v2's UPPERCASE
 * `RelationsFilterCommons` keys — lowercase connectors are rejected at
 * runtime by `relationsFilterToSQL`.
 */
const LOGICAL_OPERATOR_TO_RQB: Record<string, string> = {
  [LOGICAL_OPERATOR.AND]: 'AND',
  [LOGICAL_OPERATOR.OR]: 'OR',
  [LOGICAL_OPERATOR.NOT]: 'NOT',
};

const WHERE_LEAF_OPERATOR_KEYS = new Set<string>(Object.values(WHERE_OPERATOR));

/**
 * Alias prefix for a scoped-to-many order's correlated subquery tables (design D5) — distinct from
 * RQB v2's own `d<n>` (root) / `f<n>` (where-filter EXISTS subqueries) prefixes, so they never
 * collide inside the same compiled query (design.md S3).
 */
const SUBQUERY_ALIAS_PREFIX = 'oi';

/** One relation hop of a classified `order` dot-path (design D5). */
export interface OrderHopPlan {
  name: string;
  relation: DrizzleProcessedRelation;
}

/**
 * The classification of a single `order` clause (design D5): `plain` reads a root column, `to-one`
 * orders through a join to the relation, `to-many` compiles to a correlated scalar subquery scoped
 * by `scopeWhere` (the terminal to-many hop's relation-node `where`). `hops` is empty for a `plain`
 * clause, and for a dot-path classified WITHOUT a relations context (nothing to resolve it
 * against: the join is then looked up by the first segment of the field).
 */
export interface OrderClausePlan {
  clause: OrderClause;
  kind: 'plain' | 'to-one' | 'to-many';
  hops: OrderHopPlan[];
  columnName: string;
  scopeWhere?: DrizzleRqbWhere;
  scopeTableRelations?: Record<string, DrizzleProcessedRelation>;
  scopeTablesRelations?: Record<string, unknown>;
}

const AGGREGATE_FUNCTION_BUILDERS: Record<AggregateFunction, (column: unknown) => unknown> = {
  count: (column) => count(column as never),
  sum: (column) => sum(column as never),
  max: (column) => max(column as never),
  min: (column) => min(column as never),
  avg: (column) => avg(column as never),
};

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
export class DrizzleCriteria implements ICriteria<QueryStatement, DrizzleQueryTranslation> {
  /**
   * `relationsContext` (design D5, task 3.3) is an optional THIRD argument, assignable in place of
   * the `ICriteria` port's two-argument signature (an extra optional parameter never breaks a
   * caller with fewer arguments). It is the relations registry `DrizzleRepositoryBase` already
   * resolves (`resolveRelationsContext()`), needed to classify and validate the dot-paths of
   * `order`. A caller with no relations context gets its dot-paths planned as to-one joins looked up
   * by the first segment, unvalidated, because there is no registry to validate against.
   */
  implements(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    relationsContext?: DrizzleRelationsContext,
  ): DrizzleQueryTranslation {
    const dsl: QueryStatement = QueryDslValidator.validate(queryStatement ?? {});
    return this.translate(dsl, cQMetadata, relationsContext);
  }

  mergeQueryConstraintStatement(
    queryStatement: QueryStatement,
    constraint: QueryStatement,
  ): QueryStatement {
    const query: QueryStatement = queryStatement ?? {};
    const constraintDsl: QueryStatement = constraint ?? {};

    // Deep-merge (not a shallow spread) so a constraint's `relations`/`order`
    // do not wholesale-replace the query's — mirrors SequelizeCriteria's
    // `merge({}, queryStatement, constraint)`.
    const merged: QueryStatement = lodash.merge({}, query, constraintDsl);

    // Only combine under AND when BOTH sides provide a NON-EMPTY `where` —
    // an empty object `{}` is truthy in JS but counts as "absent" here,
    // otherwise an empty branch leaks into the AND (`{ and: [{}, x] }`).
    if (!lodash.isEmpty(query.where) && !lodash.isEmpty(constraintDsl.where)) {
      merged.where = { [LOGICAL_OPERATOR.AND]: [query.where, constraintDsl.where] };
    }

    return merged;
  }

  /**
   * Translates a validated Aurora DSL statement into the one `DrizzleQueryTranslation` every read
   * compiles from. `implements()` above (the `ICriteria` port method) is validate-then-translate;
   * this method is the raw translation step, public for callers that already hold a validated
   * statement. Every `order` dot-path is classified here (see `classifyOrderClauses`), so a
   * malformed order fails before any SQL is built.
   */
  translate(
    queryStatement: QueryStatement,
    cQMetadata?: CQMetadata,
    relationsContext?: DrizzleRelationsContext,
  ): DrizzleQueryTranslation {
    const requestTimezone = cQMetadata?.timezone;
    const where = this.translateWhereClause(queryStatement.where, requestTimezone);
    const withClause = this.translateRelationsBlock(queryStatement.relations, requestTimezone);

    return {
      where,
      with: withClause,
      orderPlans: this.classifyOrderClauses(queryStatement.order, relationsContext, withClause),
      aggregation: queryStatement.aggregation,
      limit: queryStatement.limit,
      offset: queryStatement.offset,
    };
  }

  /**
   * Step 1 of every read: builds the parent-row select with Drizzle's core select builder — joins
   * every to-one relation the `order`/aggregation reference, applies filter, ordering (a join
   * column, or a correlated subquery for a scoped to-many relation), grouping, limit and offset —
   * and returns the chainable builder (the caller executes/awaits it). Concentrates the ONLY
   * core-builder knowledge the engine needs, alongside the RQB translation above (D3).
   */
  buildSelect(
    db: DrizzleCoreBuilder,
    baseTable: DrizzleTableLike,
    relationJoins: Record<string, DrizzleRelationJoin>,
    translation: DrizzleQueryTranslation,
    whereSql?: unknown,
  ): DrizzleCoreBuilder {
    const aggregation = translation.aggregation;

    // ALWAYS select explicit columns — never a bare `db.select()`. Combined
    // with the `leftJoin`s below, a bare select makes real Drizzle return the
    // table-keyed nested shape (`{ users: {...}, roles: {...} }`) instead of
    // the flat parent row shape, which breaks `mapper.mapModelsToAggregates`.
    // `translation.with` (relation SHAPING, as opposed to the joins above
    // which only resolve filter/order/group columns) is handled separately by
    // the repository via a second RQB query keyed on the returned parent ids
    // (see `attachRelations`).
    let query = aggregation
      ? db.select(this.buildAggregationSelection(baseTable, relationJoins, aggregation))
      : db.select(getColumns(baseTable as never));

    query = query.from(baseTable);

    for (const relationName of this.collectNeededRelations(translation)) {
      const join = relationJoins[relationName];
      if (!join) {
        throw new Error(`Unknown relation "${relationName}" required by the core select builder`);
      }
      query = query.leftJoin(
        join.table,
        eq(join.sourceColumn as never, join.targetColumn as never),
      );
    }

    if (whereSql !== undefined) {
      query = query.where(whereSql);
    }

    const orderPlans = translation.orderPlans ?? [];
    if (orderPlans.length > 0) {
      query = query.orderBy(...this.buildOrderExpressions(baseTable, relationJoins, orderPlans));
    }

    if (aggregation?.groupBy && aggregation.groupBy.length > 0) {
      const groupColumns = aggregation.groupBy.map((field) =>
        this.resolveColumn(baseTable, relationJoins, field),
      );
      query = query.groupBy(...groupColumns);
    }

    if (translation.limit !== undefined) query = query.limit(translation.limit);
    if (translation.offset !== undefined) query = query.offset(translation.offset);

    return query;
  }

  /**
   * Compiles a translated RQB v2 `where` object into a drizzle SQL condition,
   * usable outside `db.query` — for `db.$count(table, sql)` and the core
   * builder fallback. Relation keys (EXISTS-on-parent) require the
   * `relationsContext` (from `defineRelations` output); column-only filters
   * work without it. Returns `undefined` for an empty filter.
   */
  whereToSql(
    table: DrizzleTableLike,
    where: DrizzleRqbWhere | undefined,
    relationsContext?: DrizzleRelationsContext,
  ): unknown {
    if (!where || Object.keys(where).length === 0) return undefined;

    const built = relationsContext
      ? relationsFilterToSQL(
          table as never,
          where as never,
          relationsContext.tableRelations as never,
          relationsContext.tablesRelations as never,
          undefined,
        )
      : relationsFilterToSQL(table as never, where as never);

    // The builder returns raw chunks: `new SQL(...)` makes them a query part. Embedded bare, `sql`
    // would render the chunk array as a value list.
    return built.sql ? new SQL(built.sql) : undefined;
  }

  // ────────────────────────────────────────────────────────────────
  // where / relations / order translation (RQB v2 object syntax)
  // ────────────────────────────────────────────────────────────────

  private translateWhereClause(
    where?: WhereClause,
    requestTimezone?: string,
  ): DrizzleRqbWhere | undefined {
    if (!where) return undefined;

    const translated: DrizzleRqbWhere = {};

    for (const [key, value] of Object.entries(where)) {
      if (key === LOGICAL_OPERATOR.AND || key === LOGICAL_OPERATOR.OR) {
        translated[LOGICAL_OPERATOR_TO_RQB[key]] = (value as WhereClause[]).map((clause) =>
          this.translateWhereClause(clause, requestTimezone),
        );
        continue;
      }

      if (key === LOGICAL_OPERATOR.NOT) {
        translated[LOGICAL_OPERATOR_TO_RQB[key]] = this.translateWhereClause(
          value as WhereClause,
          requestTimezone,
        );
        continue;
      }

      const child = value as Record<string, unknown>;
      const childKeys = Object.keys(child);
      const isLeaf =
        childKeys.length > 0 && childKeys.every((key) => WHERE_LEAF_OPERATOR_KEYS.has(key));

      translated[key] = isLeaf
        ? this.translateWhereLeaf(child as WhereLeaf, requestTimezone)
        : this.translateWhereClause(child as WhereClause, requestTimezone);
    }

    return translated;
  }

  private translateWhereLeaf(leaf: WhereLeaf, requestTimezone?: string): DrizzleRqbWhere {
    const translated: DrizzleRqbWhere = {};

    for (const [operator, rawValue] of Object.entries(leaf)) {
      const value = this.normalizeTimestampFilterValue(rawValue, requestTimezone);

      if (operator === WHERE_OPERATOR.IS_NULL) {
        translated[value ? 'isNull' : 'isNotNull'] = true;
        continue;
      }
      if (operator === WHERE_OPERATOR.BETWEEN) {
        // RQB v2's leaf grammar has no `between` — decompose to gte + lte
        const [low, high] = value as [unknown, unknown];
        translated.gte = low;
        translated.lte = high;
        continue;
      }
      if (operator === WHERE_OPERATOR.CONTAINS || operator === WHERE_OPERATOR.OVERLAP) {
        // Ergonomic DSL contract: "array contains/overlaps this value" accepts a
        // scalar RHS — but PG's `@>`/`&&` operators require an array operand on
        // both sides, so a scalar is normalized to a single-element array.
        translated[WHERE_OPERATOR_TO_RQB[operator]] = Array.isArray(value) ? value : [value];
        continue;
      }
      translated[WHERE_OPERATOR_TO_RQB[operator]] = value;
    }

    return translated;
  }

  /**
   * Limitation (f) closed (deferred by F1 to F2): re-interprets a filter
   * value that LOOKS like a timestamp (`YYYY-MM-DD HH:mm:ss`) from the
   * request timezone (`cQMetadata.timezone`) into the datasource timezone
   * (`process.env.TZ`), mirroring the Sequelize incumbent's
   * `setSequelizeFunctions` date handling. Arrays (`in`, `between` bounds)
   * are normalized element-wise; everything else passes through untouched.
   */
  private normalizeTimestampFilterValue(value: unknown, requestTimezone?: string): unknown {
    if (!requestTimezone) return value;

    if (Array.isArray(value)) {
      return value.map((element) => this.normalizeTimestampFilterValue(element, requestTimezone));
    }

    if (!DateTime.isTimestamp(value)) return value;

    return dayjs
      .tz(value as string, requestTimezone)
      .tz(process.env.TZ ?? dayjs.tz.guess?.() ?? 'UTC')
      .format('YYYY-MM-DD HH:mm:ss');
  }

  private translateRelationsBlock(
    relations?: RelationsBlock,
    requestTimezone?: string,
  ): DrizzleRqbWith | undefined {
    if (!relations) return undefined;

    const translated: DrizzleRqbWith = {};
    for (const [name, node] of Object.entries(relations)) {
      translated[name] = node === true ? true : this.translateRelationNode(node, requestTimezone);
    }
    return translated;
  }

  private translateRelationNode(
    node: RelationNode,
    requestTimezone?: string,
  ): Exclude<DrizzleRqbWith[string], true> {
    // Emit only defined keys (same convention as `toRqbFindConfig`) — an
    // `undefined` `where`/`orderBy`/`with` still travels as an own key
    // otherwise, which changes the RQB v2 config shape unnecessarily.
    const translated: Exclude<DrizzleRqbWith[string], true> = {};
    const where = this.translateWhereClause(node.where, requestTimezone);
    const orderBy = this.toRqbOrderBy(node.order);
    const withClause = this.translateRelationsBlock(node.relations, requestTimezone);

    if (where !== undefined) translated.where = where;
    if (orderBy !== undefined) translated.orderBy = orderBy;
    if (node.limit !== undefined) translated.limit = node.limit;
    if (node.offset !== undefined) translated.offset = node.offset;
    if (withClause !== undefined) translated.with = withClause;

    return translated;
  }

  private toRqbOrderBy(order?: OrderClause[]): Record<string, 'asc' | 'desc'> | undefined {
    if (!order || order.length === 0) return undefined;
    return order.reduce<Record<string, 'asc' | 'desc'>>((acc, clause) => {
      acc[clause.field] = clause.dir;
      return acc;
    }, {});
  }

  // ────────────────────────────────────────────────────────────────
  // order classification and compilation (design D1, D5)
  // ────────────────────────────────────────────────────────────────

  /**
   * Classifies every clause of an `order` list. With a relations context each dot-path is resolved
   * and validated against the registry; without one a dot-path is planned as a to-one join looked
   * up by its first segment, because there is nothing to resolve it against.
   */
  private classifyOrderClauses(
    order: OrderClause[] | undefined,
    relationsContext: DrizzleRelationsContext | undefined,
    withClause: DrizzleRqbWith | undefined,
  ): OrderClausePlan[] | undefined {
    if (!order || order.length === 0) return undefined;

    return order.map((clause) =>
      relationsContext
        ? this.classifyOrderClause(clause, relationsContext, withClause)
        : this.planWithoutRelationsContext(clause),
    );
  }

  private planWithoutRelationsContext(clause: OrderClause): OrderClausePlan {
    const dotIndex = clause.field.indexOf('.');
    return dotIndex === -1
      ? { clause, kind: 'plain', hops: [], columnName: clause.field }
      : { clause, kind: 'to-one', hops: [], columnName: clause.field.slice(dotIndex + 1) };
  }

  /**
   * Walks a single `order` dot-path over the relations registry (design D5): a bare field is
   * `plain`; a chain of exactly one to-one hop is `to-one` (a join to that relation); a chain ending
   * in EXACTLY one to-many hop, at index 0 or 1, is `to-many` — scoped by the `where` of the SAME
   * relation node `add()`/`rewriteI18nFieldReferences` already write into the statement's
   * `relations` (D4). Every other shape fails loudly, naming the field: an unknown relation, a
   * to-one chain of more than one hop (a cycle in the registry included), an unknown column on the
   * target table, two to-many hops, a to-one hop AFTER a to-many one, and any hop through a
   * many-to-many ("through"/pivot) relation, which `relationToSQL` could only compile by silently
   * dropping the pivot join condition. The verdict depends on this clause alone, never on the rest
   * of the list.
   */
  private classifyOrderClause(
    clause: OrderClause,
    relationsContext: DrizzleRelationsContext,
    withClause: DrizzleRqbWith | undefined,
  ): OrderClausePlan {
    const segments = clause.field.split('.');
    if (segments.length === 1) {
      return { clause, kind: 'plain', hops: [], columnName: segments[0] };
    }

    const relationSegments = segments.slice(0, -1);
    const columnName = segments[segments.length - 1];
    const hops: OrderHopPlan[] = [];
    let currentTableRelations = relationsContext.tableRelations as
      Record<string, DrizzleProcessedRelation> | undefined;
    let manyHopIndex = -1;

    for (let index = 0; index < relationSegments.length; index += 1) {
      const segment = relationSegments[index];
      const relation = currentTableRelations?.[segment];
      if (!relation) {
        throw new InternalServerErrorException(
          `Cannot order by "${clause.field}" — unknown relation "${segment}" in the order field.`,
        );
      }
      hops.push({ name: segment, relation });

      if (relation.throughTable) {
        throw new InternalServerErrorException(
          `Cannot order by "${clause.field}" — ordering through a many-to-many ("through") ` +
            'relation is not supported.',
        );
      }

      if (relation.relationType === 'many') {
        if (manyHopIndex !== -1) {
          throw new InternalServerErrorException(
            `Cannot order by "${clause.field}" — a dot-path may cross at most one to-many relation.`,
          );
        }
        if (index > 1) {
          throw new InternalServerErrorException(
            `Cannot order by "${clause.field}" — at most one relation hop is accepted before the ` +
              'to-many relation.',
          );
        }
        manyHopIndex = index;
      } else if (manyHopIndex !== -1) {
        throw new InternalServerErrorException(
          `Cannot order by "${clause.field}" — a to-one relation cannot follow a to-many relation.`,
        );
      }

      currentTableRelations = (
        relationsContext.tablesRelations as Record<
          string,
          { relations?: Record<string, DrizzleProcessedRelation> }
        >
      )[relation.targetTableName]?.relations;
    }

    if (manyHopIndex === -1) {
      if (hops.length > 1) {
        throw new InternalServerErrorException(
          `Cannot order by "${clause.field}" — a to-one relation dot-path accepts at most one ` +
            'relation hop.',
        );
      }
      this.assertOrderColumnExists(clause, hops, columnName);
      return { clause, kind: 'to-one', hops, columnName };
    }

    // The scoping node is the SAME one `add()`/`rewriteI18nFieldReferences` write into the
    // statement's `relations` block (design D4) — walk the already-translated `with` tree down to
    // the to-many hop's own node.
    let node: DrizzleRqbWith[string] | undefined = withClause?.[relationSegments[0]];
    for (let index = 1; index <= manyHopIndex; index += 1) {
      node = node && node !== true ? node.with?.[relationSegments[index]] : undefined;
    }

    if (!node || node === true || node.where === undefined) {
      throw new InternalServerErrorException(
        `Cannot order by "${clause.field}" — its relation carries no scoping "where" that selects a ` +
          'single row per parent (request the relation with the language constraint before sorting ' +
          'by it).',
      );
    }
    this.assertOrderColumnExists(clause, hops, columnName);

    const scopeTableRelations = (
      relationsContext.tablesRelations as Record<
        string,
        { relations?: Record<string, DrizzleProcessedRelation> }
      >
    )[hops[manyHopIndex].relation.targetTableName]?.relations;

    return {
      clause,
      kind: 'to-many',
      hops,
      columnName,
      scopeWhere: node.where,
      scopeTableRelations,
      scopeTablesRelations: relationsContext.tablesRelations,
    };
  }

  /**
   * An unknown column would compile to an empty identifier (`order by  asc`) or to
   * `select  from ...` (Postgres 42601) in the correlated subquery — reject it, naming the field,
   * before any SQL is built.
   */
  private assertOrderColumnExists(
    clause: OrderClause,
    hops: OrderHopPlan[],
    columnName: string,
  ): void {
    const targetTable = hops[hops.length - 1].relation.targetTable as Record<string, unknown>;
    if (targetTable[columnName] === undefined) {
      throw new InternalServerErrorException(
        `Cannot order by "${clause.field}" — unknown column "${columnName}" on the related table.`,
      );
    }
  }

  /**
   * Compiles the classified `order` list into the expressions of ONE `orderBy` call, in list order:
   * a `plain` clause reads its root column, a `to-one` clause reads the joined column
   * (`buildSelect` joined it), a `to-many` clause is a correlated scalar subquery built hop by hop
   * with `relationToSQL` (join conditions, the first one correlated to the REAL root table) and,
   * for the terminal to-many hop only, `relationsFilterToSQL` (the scoping `where`, every value
   * bound as a parameter — never interpolated). Subquery aliases use their own `oi<n>` prefix: the
   * to-one joins carry their table names, so the two never collide, nor do two subqueries.
   */
  private buildOrderExpressions(
    baseTable: DrizzleTableLike,
    relationJoins: Record<string, DrizzleRelationJoin>,
    plans: OrderClausePlan[],
  ): unknown[] {
    let aliasIndex = 0;

    return plans.map((plan) => {
      const direction = plan.clause.dir === 'desc' ? desc : asc;

      if (plan.kind === 'plain') {
        // Checked here because only `buildSelect` knows the root table: an unknown column would
        // otherwise compile to an empty identifier (`order by  asc`).
        const column = (baseTable as Record<string, unknown>)[plan.columnName];
        if (column === undefined) {
          throw new InternalServerErrorException(
            `Cannot order by "${plan.clause.field}" — unknown column "${plan.columnName}".`,
          );
        }
        return direction(column as never);
      }

      if (plan.kind === 'to-one') {
        return direction(this.resolveColumn(baseTable, relationJoins, plan.clause.field) as never);
      }

      const aliasedTargets: DrizzleTableLike[] = [];
      let previousAlias: DrizzleTableLike = baseTable;
      const joinConditions: unknown[] = [];

      for (const hop of plan.hops) {
        const aliasedTarget = aliasedTable(
          hop.relation.targetTable as never,
          `${SUBQUERY_ALIAS_PREFIX}${aliasIndex}`,
        ) as unknown as DrizzleTableLike;
        aliasIndex += 1;

        const { filter } = relationToSQL(
          hop.relation as never,
          previousAlias as never,
          aliasedTarget as never,
        );
        joinConditions.push(new SQL(filter));
        aliasedTargets.push(aliasedTarget);
        previousAlias = aliasedTarget;
      }

      const finalAlias = aliasedTargets[aliasedTargets.length - 1];

      if (plan.scopeWhere) {
        const scope = relationsFilterToSQL(
          finalAlias as never,
          plan.scopeWhere as never,
          (plan.scopeTableRelations ?? {}) as never,
          plan.scopeTablesRelations as never,
          undefined,
        );
        if (scope.sql) joinConditions.push(new SQL(scope.sql));
      }

      const fromSql = sql.join(
        aliasedTargets.map((aliasedTarget) => new SQL(getTableAsAliasSQL(aliasedTarget as never))),
        sql`, `,
      );
      const whereSql = and(...(joinConditions as never[]));
      // No `limit 1`: the companion's unique (country_id, lang_id) index makes this one row by
      // construction (design D-D). A `limit 1` here would turn a genuine multi-row bug into a
      // silent arbitrary pick instead of letting Postgres fail loudly (golden rule 2).
      const columnRef = (finalAlias as Record<string, unknown>)[plan.columnName];
      return direction(sql`(select ${columnRef} from ${fromSql} where ${whereSql})` as never);
    });
  }

  // ────────────────────────────────────────────────────────────────
  // core select builder helpers
  // ────────────────────────────────────────────────────────────────

  /**
   * Public so a repository can pre-validate, BEFORE calling `buildSelect`, which relation names a
   * translation's to-one order clauses and aggregation dot-paths actually need — e.g. to reject a
   * to-MANY relation with a descriptive error instead of letting the generic "Unknown relation"
   * throw surface for a relation the core builder can never join (see
   * `DrizzleRepositoryBase.resolveRelationJoins`). A scoped to-many order is a subquery, never a
   * join, so it contributes none.
   */
  collectNeededRelations(translation: DrizzleQueryTranslation): string[] {
    const relationNames = new Set<string>();

    for (const plan of translation.orderPlans ?? []) {
      if (plan.kind !== 'to-one') continue;
      const relationName = this.relationNameFromField(plan.clause.field);
      if (relationName) relationNames.add(relationName);
    }

    for (const field of translation.aggregation?.groupBy ?? []) {
      const relationName = this.relationNameFromField(field);
      if (relationName) relationNames.add(relationName);
    }

    for (const aggregateField of translation.aggregation?.fields ?? []) {
      const relationName = this.relationNameFromField(aggregateField.field);
      if (relationName) relationNames.add(relationName);
    }

    return [...relationNames];
  }

  private relationNameFromField(field: string): string | undefined {
    const dotIndex = field.indexOf('.');
    return dotIndex === -1 ? undefined : field.slice(0, dotIndex);
  }

  private resolveColumn(
    baseTable: DrizzleTableLike,
    relationJoins: Record<string, DrizzleRelationJoin>,
    field: string,
  ): unknown {
    const relationName = this.relationNameFromField(field);
    if (!relationName) return (baseTable as Record<string, unknown>)[field];

    const join = relationJoins[relationName];
    if (!join) {
      throw new Error(`Unknown relation "${relationName}" referenced by field "${field}"`);
    }

    const columnName = field.slice(relationName.length + 1);
    return (join.table as Record<string, unknown>)[columnName];
  }

  private buildAggregationSelection(
    baseTable: DrizzleTableLike,
    relationJoins: Record<string, DrizzleRelationJoin>,
    aggregation: AggregationBlock,
  ): Record<string, unknown> {
    const selection: Record<string, unknown> = {};

    for (const groupField of aggregation.groupBy ?? []) {
      selection[groupField] = this.resolveColumn(baseTable, relationJoins, groupField);
    }

    for (const aggregateField of aggregation.fields) {
      const column = this.resolveColumn(baseTable, relationJoins, aggregateField.field);
      const buildAggregate = AGGREGATE_FUNCTION_BUILDERS[aggregateField.fn];
      const key = aggregateField.as ?? `${aggregateField.fn}_${aggregateField.field}`;
      selection[key] = buildAggregate(column);
    }

    return selection;
  }
}
