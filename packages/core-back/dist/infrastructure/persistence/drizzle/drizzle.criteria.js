"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrizzleCriteria = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const timezone_1 = __importDefault(require("dayjs/plugin/timezone"));
const utc_1 = __importDefault(require("dayjs/plugin/utc"));
const drizzle_orm_1 = require("drizzle-orm");
const lodash_1 = require("lodash");
const domain_1 = require("../../../domain");
dayjs_1.default.extend(utc_1.default);
dayjs_1.default.extend(timezone_1.default);
/**
 * Aurora where-leaf operators renamed to their RQB v2 `RelationsFieldFilter`
 * equivalent (identity-like rename). Special cases handled in
 * `translateWhereLeaf`: `isNull: false` → `isNotNull: true`, and `between`
 * (absent from the RQB leaf grammar) decomposed to `gte` + `lte`.
 */
const WHERE_OPERATOR_TO_RQB = {
    [domain_1.WHERE_OPERATOR.I_LIKE]: 'ilike',
    [domain_1.WHERE_OPERATOR.EQ]: 'eq',
    [domain_1.WHERE_OPERATOR.NE]: 'ne',
    [domain_1.WHERE_OPERATOR.GT]: 'gt',
    [domain_1.WHERE_OPERATOR.GTE]: 'gte',
    [domain_1.WHERE_OPERATOR.LT]: 'lt',
    [domain_1.WHERE_OPERATOR.LTE]: 'lte',
    [domain_1.WHERE_OPERATOR.IN]: 'in',
    [domain_1.WHERE_OPERATOR.NOT_IN]: 'notIn',
    [domain_1.WHERE_OPERATOR.CONTAINS]: 'arrayContains',
    [domain_1.WHERE_OPERATOR.OVERLAP]: 'arrayOverlaps',
};
/**
 * Aurora logical connectors renamed to RQB v2's UPPERCASE
 * `RelationsFilterCommons` keys — lowercase connectors are rejected at
 * runtime by `relationsFilterToSQL`.
 */
const LOGICAL_OPERATOR_TO_RQB = {
    [domain_1.LOGICAL_OPERATOR.AND]: 'AND',
    [domain_1.LOGICAL_OPERATOR.OR]: 'OR',
    [domain_1.LOGICAL_OPERATOR.NOT]: 'NOT',
};
const WHERE_LEAF_OPERATOR_KEYS = new Set(Object.values(domain_1.WHERE_OPERATOR));
const AGGREGATE_FUNCTION_BUILDERS = {
    count: (column) => (0, drizzle_orm_1.count)(column),
    sum: (column) => (0, drizzle_orm_1.sum)(column),
    max: (column) => (0, drizzle_orm_1.max)(column),
    min: (column) => (0, drizzle_orm_1.min)(column),
    avg: (column) => (0, drizzle_orm_1.avg)(column),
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
class DrizzleCriteria {
    implements(queryStatement, cQMetadata) {
        const dsl = domain_1.QueryDslValidator.validate(queryStatement ?? {});
        return this.translate(dsl, cQMetadata);
    }
    mergeQueryConstraintStatement(queryStatement, constraint) {
        const query = queryStatement ?? {};
        const constraintDsl = constraint ?? {};
        // Deep-merge (not a shallow spread) so a constraint's `relations`/`order`
        // do not wholesale-replace the query's — mirrors SequelizeCriteria's
        // `merge({}, queryStatement, constraint)`.
        const merged = (0, lodash_1.merge)({}, query, constraintDsl);
        // Only combine under AND when BOTH sides provide a NON-EMPTY `where` —
        // an empty object `{}` is truthy in JS but counts as "absent" here,
        // otherwise an empty branch leaks into the AND (`{ and: [{}, x] }`).
        if (!(0, lodash_1.isEmpty)(query.where) && !(0, lodash_1.isEmpty)(constraintDsl.where)) {
            merged.where = { [domain_1.LOGICAL_OPERATOR.AND]: [query.where, constraintDsl.where] };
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
    translate(queryStatement, cQMetadata) {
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
    buildCoreFallbackSelect(db, baseTable, relationJoins, translation, whereSql) {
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
            : db.select((0, drizzle_orm_1.getColumns)(baseTable));
        query = query.from(baseTable);
        for (const relationName of this.collectNeededRelations(translation)) {
            const join = relationJoins[relationName];
            if (!join) {
                throw new Error(`Unknown relation "${relationName}" required by the core builder fallback`);
            }
            query = query.leftJoin(join.table, (0, drizzle_orm_1.eq)(join.sourceColumn, join.targetColumn));
        }
        if (whereSql !== undefined) {
            query = query.where(whereSql);
        }
        if (translation.orderBy && translation.orderBy.length > 0) {
            const orderColumns = translation.orderBy.map((clause) => {
                const column = this.resolveColumn(baseTable, relationJoins, clause.field);
                return clause.dir === 'desc' ? (0, drizzle_orm_1.desc)(column) : (0, drizzle_orm_1.asc)(column);
            });
            query = query.orderBy(...orderColumns);
        }
        if (aggregation?.groupBy && aggregation.groupBy.length > 0) {
            const groupColumns = aggregation.groupBy.map((field) => this.resolveColumn(baseTable, relationJoins, field));
            query = query.groupBy(...groupColumns);
        }
        if (translation.limit !== undefined)
            query = query.limit(translation.limit);
        if (translation.offset !== undefined)
            query = query.offset(translation.offset);
        return query;
    }
    /**
     * Compiles a translated RQB v2 `where` object into a drizzle SQL condition,
     * usable outside `db.query` — for `db.$count(table, sql)` and the core
     * builder fallback. Relation keys (EXISTS-on-parent) require the
     * `relationsContext` (from `defineRelations` output); column-only filters
     * work without it. Returns `undefined` for an empty filter.
     */
    whereToSql(table, where, relationsContext) {
        if (!where || Object.keys(where).length === 0)
            return undefined;
        if (relationsContext) {
            return (0, drizzle_orm_1.relationsFilterToSQL)(table, where, relationsContext.tableRelations, relationsContext.tablesRelations);
        }
        return (0, drizzle_orm_1.relationsFilterToSQL)(table, where);
    }
    // ────────────────────────────────────────────────────────────────
    // where / relations / order translation (RQB v2 object syntax)
    // ────────────────────────────────────────────────────────────────
    translateWhereClause(where, requestTimezone) {
        if (!where)
            return undefined;
        const translated = {};
        for (const [key, value] of Object.entries(where)) {
            if (key === domain_1.LOGICAL_OPERATOR.AND || key === domain_1.LOGICAL_OPERATOR.OR) {
                translated[LOGICAL_OPERATOR_TO_RQB[key]] = value.map((clause) => this.translateWhereClause(clause, requestTimezone));
                continue;
            }
            if (key === domain_1.LOGICAL_OPERATOR.NOT) {
                translated[LOGICAL_OPERATOR_TO_RQB[key]] = this.translateWhereClause(value, requestTimezone);
                continue;
            }
            const child = value;
            const childKeys = Object.keys(child);
            const isLeaf = childKeys.length > 0 && childKeys.every((key) => WHERE_LEAF_OPERATOR_KEYS.has(key));
            translated[key] = isLeaf
                ? this.translateWhereLeaf(child, requestTimezone)
                : this.translateWhereClause(child, requestTimezone);
        }
        return translated;
    }
    translateWhereLeaf(leaf, requestTimezone) {
        const translated = {};
        for (const [operator, rawValue] of Object.entries(leaf)) {
            const value = this.normalizeTimestampFilterValue(rawValue, requestTimezone);
            if (operator === domain_1.WHERE_OPERATOR.IS_NULL) {
                translated[value ? 'isNull' : 'isNotNull'] = true;
                continue;
            }
            if (operator === domain_1.WHERE_OPERATOR.BETWEEN) {
                // RQB v2's leaf grammar has no `between` — decompose to gte + lte
                const [low, high] = value;
                translated.gte = low;
                translated.lte = high;
                continue;
            }
            if (operator === domain_1.WHERE_OPERATOR.CONTAINS ||
                operator === domain_1.WHERE_OPERATOR.OVERLAP) {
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
    normalizeTimestampFilterValue(value, requestTimezone) {
        if (!requestTimezone)
            return value;
        if (Array.isArray(value)) {
            return value.map((element) => this.normalizeTimestampFilterValue(element, requestTimezone));
        }
        if (!domain_1.DateTime.isTimestamp(value))
            return value;
        return dayjs_1.default
            .tz(value, requestTimezone)
            .tz(process.env.TZ ?? dayjs_1.default.tz.guess?.() ?? 'UTC')
            .format('YYYY-MM-DD HH:mm:ss');
    }
    translateRelationsBlock(relations, requestTimezone) {
        if (!relations)
            return undefined;
        const translated = {};
        for (const [name, node] of Object.entries(relations)) {
            translated[name] = node === true ? true : this.translateRelationNode(node, requestTimezone);
        }
        return translated;
    }
    translateRelationNode(node, requestTimezone) {
        // Emit only defined keys (same convention as `toRqbFindConfig`) — an
        // `undefined` `where`/`orderBy`/`with` still travels as an own key
        // otherwise, which changes the RQB v2 config shape unnecessarily.
        const translated = {};
        const where = this.translateWhereClause(node.where, requestTimezone);
        const orderBy = this.toRqbOrderBy(node.order);
        const withClause = this.translateRelationsBlock(node.relations, requestTimezone);
        if (where !== undefined)
            translated.where = where;
        if (orderBy !== undefined)
            translated.orderBy = orderBy;
        if (node.limit !== undefined)
            translated.limit = node.limit;
        if (node.offset !== undefined)
            translated.offset = node.offset;
        if (withClause !== undefined)
            translated.with = withClause;
        return translated;
    }
    hasRelationOrderColumn(order) {
        return (order ?? []).some((clause) => clause.field.includes('.'));
    }
    toRqbOrderBy(order) {
        if (!order || order.length === 0)
            return undefined;
        return order.reduce((acc, clause) => {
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
    collectNeededRelations(translation) {
        const relationNames = new Set();
        for (const clause of translation.orderBy ?? []) {
            const relationName = this.relationNameFromField(clause.field);
            if (relationName)
                relationNames.add(relationName);
        }
        for (const field of translation.aggregation?.groupBy ?? []) {
            const relationName = this.relationNameFromField(field);
            if (relationName)
                relationNames.add(relationName);
        }
        for (const aggregateField of translation.aggregation?.fields ?? []) {
            const relationName = this.relationNameFromField(aggregateField.field);
            if (relationName)
                relationNames.add(relationName);
        }
        return [...relationNames];
    }
    relationNameFromField(field) {
        const dotIndex = field.indexOf('.');
        return dotIndex === -1 ? undefined : field.slice(0, dotIndex);
    }
    resolveColumn(baseTable, relationJoins, field) {
        const relationName = this.relationNameFromField(field);
        if (!relationName)
            return baseTable[field];
        const join = relationJoins[relationName];
        if (!join) {
            throw new Error(`Unknown relation "${relationName}" referenced by field "${field}"`);
        }
        const columnName = field.slice(relationName.length + 1);
        return join.table[columnName];
    }
    buildAggregationSelection(baseTable, relationJoins, aggregation) {
        const selection = {};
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
exports.DrizzleCriteria = DrizzleCriteria;
//# sourceMappingURL=drizzle.criteria.js.map