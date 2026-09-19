import dayjs from 'dayjs';
// dayjs ships no `exports` map, so `nodenext` needs each plugin's real file extension.
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import {
  asc,
  avg,
  count,
  desc,
  eq,
  getColumns,
  max,
  min,
  relationsFilterToSQL,
  sum,
} from 'drizzle-orm';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import {
  LOGICAL_OPERATOR,
  WHERE_OPERATOR,
  AggregateFunction,
  AggregationBlock,
  OrderClause,
  QueryDslValidator,
  QueryStatement,
  RelationNode,
  RelationsBlock,
  WhereClause,
  WhereLeaf,
  CQMetadata,
  DateTime,
  ICriteria,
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
  implements(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): DrizzleQueryTranslation {
    const dsl: QueryStatement = QueryDslValidator.validate(queryStatement ?? {});
    return this.translate(dsl, cQMetadata);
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
   * Translates a validated Aurora DSL statement into either an RQB v2 query
   * shape or a core-builder fallback descriptor. `implements()` above (the
   * `ICriteria` port method) is validate-then-translate; this method is the
   * raw translation step, public for callers that already hold a validated
   * statement.
   */
  translate(
    queryStatement: QueryStatement,
    cQMetadata?: CQMetadata,
  ): DrizzleQueryTranslation {
    const requestTimezone = cQMetadata?.timezone;
    const where = this.translateWhereClause(queryStatement.where, requestTimezone);
    const withClause = this.translateRelationsBlock(queryStatement.relations, requestTimezone);

    const needsAggregationFallback = queryStatement.aggregation !== undefined;
    const needsOrderFallback = this.hasRelationOrderColumn(queryStatement.order);

    if (needsAggregationFallback || needsOrderFallback) {
      return {
        engine: 'core',
        reason: needsAggregationFallback ? 'aggregation' : 'order-by-relation',
        where,
        with: withClause,
        orderBy: queryStatement.order,
        aggregation: queryStatement.aggregation,
        limit: queryStatement.limit,
        offset: queryStatement.offset,
      };
    }

    return {
      engine: 'rqb',
      where,
      with: withClause,
      orderBy: this.toRqbOrderBy(queryStatement.order),
      limit: queryStatement.limit,
      offset: queryStatement.offset,
    };
  }

  /**
   * Executes the core select builder fallback for a translation that RQB v2
   * cannot express: joins every relation the `order`/aggregation reference,
   * applies ordering/grouping against the resolved columns, and returns the
   * chainable builder (the caller executes/awaits it). Concentrates the ONLY
   * core-builder knowledge the engine needs, alongside the RQB translation
   * above (D3).
   */
  buildCoreFallbackSelect(
    db: DrizzleCoreBuilder,
    baseTable: DrizzleTableLike,
    relationJoins: Record<string, DrizzleRelationJoin>,
    translation: DrizzleCoreFallbackTranslation,
    whereSql?: unknown,
  ): DrizzleCoreBuilder {
    const aggregation = translation.aggregation;

    // ALWAYS select explicit columns — never a bare `db.select()`. Combined
    // with the `leftJoin`s below, a bare select makes real Drizzle return the
    // table-keyed nested shape (`{ users: {...}, roles: {...} }`) instead of
    // the flat parent row shape the RQB path returns, which breaks
    // `mapper.mapModelsToAggregates`. `translation.with` (relation SHAPING,
    // as opposed to the joins above which only resolve filter/order/group
    // columns) is handled separately by the repository via a second RQB
    // query keyed on the returned parent ids (see `attachRelations`).
    let query = aggregation
      ? db.select(this.buildAggregationSelection(baseTable, relationJoins, aggregation))
      : db.select(getColumns(baseTable as never));

    query = query.from(baseTable);

    for (const relationName of this.collectNeededRelations(translation)) {
      const join = relationJoins[relationName];
      if (!join) {
        throw new Error(`Unknown relation "${relationName}" required by the core builder fallback`);
      }
      query = query.leftJoin(
        join.table,
        eq(join.sourceColumn as never, join.targetColumn as never),
      );
    }

    if (whereSql !== undefined) {
      query = query.where(whereSql);
    }

    if (translation.orderBy && translation.orderBy.length > 0) {
      const orderColumns = translation.orderBy.map((clause) => {
        const column = this.resolveColumn(baseTable, relationJoins, clause.field);
        return clause.dir === 'desc' ? desc(column as never) : asc(column as never);
      });
      query = query.orderBy(...orderColumns);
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

    if (relationsContext) {
      return relationsFilterToSQL(
        table as never,
        where as never,
        relationsContext.tableRelations as never,
        relationsContext.tablesRelations as never,
      );
    }

    return relationsFilterToSQL(table as never, where as never);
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
      if (
        operator === WHERE_OPERATOR.CONTAINS ||
        operator === WHERE_OPERATOR.OVERLAP
      ) {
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

  private hasRelationOrderColumn(order?: OrderClause[]): boolean {
    return (order ?? []).some((clause) => clause.field.includes('.'));
  }

  private toRqbOrderBy(order?: OrderClause[]): Record<string, 'asc' | 'desc'> | undefined {
    if (!order || order.length === 0) return undefined;
    return order.reduce<Record<string, 'asc' | 'desc'>>((acc, clause) => {
      acc[clause.field] = clause.dir;
      return acc;
    }, {});
  }

  // ────────────────────────────────────────────────────────────────
  // core select builder fallback helpers
  // ────────────────────────────────────────────────────────────────

  /**
   * Public (beyond the fallback-select internals) so a repository can
   * pre-validate, BEFORE calling `buildCoreFallbackSelect`, which relation
   * names a translation's order/aggregation dot-paths actually need — e.g. to
   * reject a to-MANY relation with a descriptive error instead of letting the
   * generic "Unknown relation" throw below surface for a relation the
   * core-builder fallback can never join (see `DrizzleRepositoryBase.resolveRelationJoins`).
   */
  collectNeededRelations(translation: DrizzleCoreFallbackTranslation): string[] {
    const relationNames = new Set<string>();

    for (const clause of translation.orderBy ?? []) {
      const relationName = this.relationNameFromField(clause.field);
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
