"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryDslValidator = exports.DEFAULT_MAX_DEPTH = exports.DEFAULT_MAX_LIMIT = void 0;
const operator_1 = require("./operator");
const query_dsl_error_1 = require("./query-dsl.error");
const TOP_LEVEL_KEYS = new Set([
    'where',
    'relations',
    'order',
    'aggregation',
    'limit',
    'offset',
]);
const WHERE_OPERATOR_KEYS = new Set(Object.values(operator_1.WHERE_OPERATOR));
const ORDER_DIRECTION_KEYS = new Set(Object.values(operator_1.ORDER_DIRECTION));
const AGGREGATE_FUNCTION_KEYS = new Set(Object.values(operator_1.AGGREGATE_FUNCTION));
const RELATION_NODE_KEYS = new Set(['where', 'order', 'limit', 'offset', 'relations']);
const ORDER_CLAUSE_KEYS = new Set(['field', 'dir']);
const AGGREGATION_KEYS = new Set(['fields', 'groupBy']);
const AGGREGATE_FIELD_KEYS = new Set(['fn', 'field', 'as']);
/**
 * RQB v2 reserved filter keys (`RelationsFilterCommons`), explicitly DENIED as
 * field/relation names at every depth. `RAW` is an SQL escape hatch inside
 * drizzle's own grammar — not exploitable via JSON today (it needs a callable
 * or SQLWrapper), but this boundary must not rest on that implementation
 * detail. `AND`/`OR`/`NOT` would collide with the translated connectors.
 */
const RESERVED_RQB_KEYS = new Set(['RAW', 'AND', 'OR', 'NOT']);
/**
 * Generous default cap for `limit`: today's frontend list prefetch uses
 * limit 1000, so 10x headroom keeps legitimate callers unaffected while
 * closing the unbounded-pagination hole (limit 1e12 → full table dump).
 */
exports.DEFAULT_MAX_LIMIT = 10000;
/**
 * Default recursion depth cap for the `where` tree + `relations` nesting.
 * Deep crafted JSON must produce a validation error, never a stack overflow.
 */
exports.DEFAULT_MAX_DEPTH = 10;
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isScalar(value) {
    return (value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean');
}
function assertKnownKeys(target, allowed, path) {
    for (const key of Object.keys(target)) {
        if (!allowed.has(key)) {
            throw new query_dsl_error_1.QueryDslError(`${path}.${key}`, `unknown key "${key}"`);
        }
    }
}
/**
 * Whitelist walker for the Aurora Query DSL — the SECURITY BOUNDARY that
 * closes the injection surface the Sequelize-shaped contract used to open
 * (`attributes: { literal: ... }`, `fn`, `col`). Default-deny: any operator or
 * key not explicitly recognized is rejected before translation or execution.
 *
 * Pure and DB-free: it only walks the tree and checks shape, so it is
 * exhaustively unit-testable.
 */
class QueryDslValidator {
    static validate(statement, options) {
        if (!isPlainObject(statement)) {
            throw new query_dsl_error_1.QueryDslError('$', 'query statement must be a plain object');
        }
        const context = {
            maxLimit: options?.maxLimit ?? exports.DEFAULT_MAX_LIMIT,
            maxDepth: options?.maxDepth ?? exports.DEFAULT_MAX_DEPTH,
        };
        assertKnownKeys(statement, TOP_LEVEL_KEYS, '$');
        if ('where' in statement)
            this.validateWhereClause(statement.where, '$.where', context, 1);
        if ('relations' in statement) {
            this.validateRelationsBlock(statement.relations, '$.relations', context, 1);
        }
        if ('order' in statement)
            this.validateOrder(statement.order, '$.order');
        if ('aggregation' in statement) {
            this.validateAggregation(statement.aggregation, '$.aggregation');
        }
        if ('limit' in statement)
            this.validateLimit(statement.limit, '$.limit', context);
        if ('offset' in statement)
            this.validateOffset(statement.offset, '$.offset');
        return statement;
    }
    static validateLimit(value, path, context) {
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be a non-negative safe integer');
        }
        if (value > context.maxLimit) {
            throw new query_dsl_error_1.QueryDslError(path, `must not exceed ${context.maxLimit}`);
        }
    }
    static validateOffset(value, path) {
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be a non-negative safe integer');
        }
    }
    static assertDepth(depth, context, path) {
        if (depth > context.maxDepth) {
            throw new query_dsl_error_1.QueryDslError(path, `maximum nesting depth of ${context.maxDepth} exceeded`);
        }
    }
    static validateWhereClause(value, path, context, depth) {
        this.assertDepth(depth, context, path);
        if (!isPlainObject(value)) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be a plain object');
        }
        for (const [key, child] of Object.entries(value)) {
            const childPath = `${path}.${key}`;
            if (key === operator_1.LOGICAL_OPERATOR.AND || key === operator_1.LOGICAL_OPERATOR.OR) {
                if (!Array.isArray(child)) {
                    throw new query_dsl_error_1.QueryDslError(childPath, `"${key}" must be an array of where clauses`);
                }
                child.forEach((node, index) => this.validateWhereClause(node, `${childPath}[${index}]`, context, depth + 1));
                continue;
            }
            if (key === operator_1.LOGICAL_OPERATOR.NOT) {
                this.validateWhereClause(child, childPath, context, depth + 1);
                continue;
            }
            // Defense-in-depth: RQB reserved keys must never travel as field/relation names.
            if (RESERVED_RQB_KEYS.has(key)) {
                throw new query_dsl_error_1.QueryDslError(childPath, `reserved key "${key}" is not allowed`);
            }
            // Field or relation key: `{ eq: ... }` (leaf) vs `{ someField: { ... } }` (nested relation where).
            if (!isPlainObject(child)) {
                throw new query_dsl_error_1.QueryDslError(childPath, 'must be an operator object (e.g. { eq: ... }) or a nested relation where clause');
            }
            const childKeys = Object.keys(child);
            // `{}` is neither a valid leaf (no operator to apply) nor a meaningful
            // nested relation where (no field/relation to filter on) — left
            // unrejected it silently falls through to the relation-where recursion
            // below (an empty object tree validates fine) and only explodes later,
            // at RQB runtime, with an opaque "Unknown relational field" error.
            if (childKeys.length === 0) {
                throw new query_dsl_error_1.QueryDslError(childPath, 'must not be an empty object');
            }
            const isLeaf = childKeys.every((key) => WHERE_OPERATOR_KEYS.has(key));
            if (isLeaf) {
                this.validateWhereLeaf(child, childPath);
            }
            else {
                // A relation key inside `where` filters the PARENT via EXISTS — same tree shape, recurse.
                this.validateWhereClause(child, childPath, context, depth + 1);
            }
        }
    }
    static validateWhereLeaf(leaf, path) {
        for (const [operator, value] of Object.entries(leaf)) {
            const operatorPath = `${path}.${operator}`;
            if (!WHERE_OPERATOR_KEYS.has(operator)) {
                throw new query_dsl_error_1.QueryDslError(operatorPath, `unknown operator "${operator}"`);
            }
            switch (operator) {
                case operator_1.WHERE_OPERATOR.I_LIKE:
                    if (typeof value !== 'string') {
                        throw new query_dsl_error_1.QueryDslError(operatorPath, 'iLike expects a string');
                    }
                    break;
                case operator_1.WHERE_OPERATOR.EQ:
                case operator_1.WHERE_OPERATOR.NE:
                case operator_1.WHERE_OPERATOR.GT:
                case operator_1.WHERE_OPERATOR.GTE:
                case operator_1.WHERE_OPERATOR.LT:
                case operator_1.WHERE_OPERATOR.LTE:
                    if (!isScalar(value)) {
                        throw new query_dsl_error_1.QueryDslError(operatorPath, `${operator} expects a scalar value`);
                    }
                    break;
                case operator_1.WHERE_OPERATOR.IN:
                case operator_1.WHERE_OPERATOR.NOT_IN:
                    if (!Array.isArray(value) || !value.every(isScalar)) {
                        throw new query_dsl_error_1.QueryDslError(operatorPath, `${operator} expects an array of scalars`);
                    }
                    break;
                case operator_1.WHERE_OPERATOR.BETWEEN:
                    if (!Array.isArray(value) || value.length !== 2 || !value.every(isScalar)) {
                        throw new query_dsl_error_1.QueryDslError(operatorPath, 'between expects a 2-element scalar tuple');
                    }
                    break;
                case operator_1.WHERE_OPERATOR.IS_NULL:
                    if (typeof value !== 'boolean') {
                        throw new query_dsl_error_1.QueryDslError(operatorPath, 'isNull expects a boolean');
                    }
                    break;
                case operator_1.WHERE_OPERATOR.CONTAINS:
                case operator_1.WHERE_OPERATOR.OVERLAP:
                    // Symmetric with `contains`: the translator (`DrizzleCriteria.translateWhereLeaf`)
                    // normalizes a scalar RHS to a single-element array for BOTH operators
                    // before compiling to PG's `@>`/`&&`, so the validator must accept the
                    // same shape for both — rejecting a scalar `overlap` here would make
                    // that normalization dead code in practice.
                    if (!isScalar(value) && !(Array.isArray(value) && value.every(isScalar))) {
                        throw new query_dsl_error_1.QueryDslError(operatorPath, `${operator} expects a scalar or an array of scalars`);
                    }
                    break;
            }
        }
    }
    static validateRelationsBlock(value, path, context, depth) {
        this.assertDepth(depth, context, path);
        if (!isPlainObject(value)) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be a plain object');
        }
        for (const [relationName, node] of Object.entries(value)) {
            const nodePath = `${path}.${relationName}`;
            // Defense-in-depth: RQB reserved keys must never travel as relation names.
            if (RESERVED_RQB_KEYS.has(relationName)) {
                throw new query_dsl_error_1.QueryDslError(nodePath, `reserved key "${relationName}" is not allowed`);
            }
            if (node === true)
                continue;
            this.validateRelationNode(node, nodePath, context, depth);
        }
    }
    static validateRelationNode(value, path, context, depth) {
        if (!isPlainObject(value)) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be `true` or a relation node object');
        }
        assertKnownKeys(value, RELATION_NODE_KEYS, path);
        if ('where' in value) {
            this.validateWhereClause(value.where, `${path}.where`, context, depth + 1);
        }
        // `allowRelationPath: false` — a dot-path order field at the TOP level
        // routes the whole query to the core-builder fallback (join resolves the
        // column); inside a relation node there is no such fallback (RQB's
        // `orderBy` for a relation is scoped to that relation's own columns), so
        // a dot-path here would pass validation and only fail at RQB runtime.
        if ('order' in value)
            this.validateOrder(value.order, `${path}.order`, false);
        if ('limit' in value)
            this.validateLimit(value.limit, `${path}.limit`, context);
        if ('offset' in value)
            this.validateOffset(value.offset, `${path}.offset`);
        if ('relations' in value) {
            this.validateRelationsBlock(value.relations, `${path}.relations`, context, depth + 1);
        }
    }
    /**
     * @param allowRelationPath - Whether a dot-path `field` (relation-column
     * order) is accepted. `true` at the top level (routed to the core-builder
     * fallback); `false` inside a relation node, where no fallback exists.
     */
    static validateOrder(value, path, allowRelationPath = true) {
        if (!Array.isArray(value)) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be an array of { field, dir }');
        }
        value.forEach((clause, index) => {
            const clausePath = `${path}[${index}]`;
            if (!isPlainObject(clause)) {
                throw new query_dsl_error_1.QueryDslError(clausePath, 'must be an object { field, dir }');
            }
            assertKnownKeys(clause, ORDER_CLAUSE_KEYS, clausePath);
            if (typeof clause.field !== 'string' || clause.field.length === 0) {
                throw new query_dsl_error_1.QueryDslError(`${clausePath}.field`, 'must be a non-empty string');
            }
            if (!allowRelationPath && clause.field.includes('.')) {
                throw new query_dsl_error_1.QueryDslError(`${clausePath}.field`, 'dot-path relation-column ordering is not supported inside a relation node');
            }
            if (typeof clause.dir !== 'string' || !ORDER_DIRECTION_KEYS.has(clause.dir)) {
                throw new query_dsl_error_1.QueryDslError(`${clausePath}.dir`, 'must be "asc" or "desc"');
            }
        });
    }
    static validateAggregation(value, path) {
        if (!isPlainObject(value)) {
            throw new query_dsl_error_1.QueryDslError(path, 'must be a plain object');
        }
        assertKnownKeys(value, AGGREGATION_KEYS, path);
        if (!Array.isArray(value.fields) || value.fields.length === 0) {
            throw new query_dsl_error_1.QueryDslError(`${path}.fields`, 'must be a non-empty array');
        }
        value.fields.forEach((field, index) => {
            const fieldPath = `${path}.fields[${index}]`;
            if (!isPlainObject(field)) {
                throw new query_dsl_error_1.QueryDslError(fieldPath, 'must be an object { fn, field, as? }');
            }
            assertKnownKeys(field, AGGREGATE_FIELD_KEYS, fieldPath);
            if (typeof field.fn !== 'string' || !AGGREGATE_FUNCTION_KEYS.has(field.fn)) {
                throw new query_dsl_error_1.QueryDslError(`${fieldPath}.fn`, 'unknown aggregate function');
            }
            if (typeof field.field !== 'string' || field.field.length === 0) {
                throw new query_dsl_error_1.QueryDslError(`${fieldPath}.field`, 'must be a non-empty string');
            }
            if ('as' in field && typeof field.as !== 'string') {
                throw new query_dsl_error_1.QueryDslError(`${fieldPath}.as`, 'must be a string');
            }
        });
        if ('groupBy' in value) {
            if (!Array.isArray(value.groupBy) ||
                !value.groupBy.every((entry) => typeof entry === 'string')) {
                throw new query_dsl_error_1.QueryDslError(`${path}.groupBy`, 'must be an array of strings');
            }
        }
    }
}
exports.QueryDslValidator = QueryDslValidator;
//# sourceMappingURL=query-dsl-validator.js.map