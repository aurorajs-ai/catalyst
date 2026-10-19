import {
  FieldSchema,
  FieldSchemaRelation,
  FieldSchemaScalar,
  isFieldSchemaRelation,
} from '../../modules/type-handlers/shared/type-handler.types.js';
import { DEFAULT_MAX_DEPTH, LOGICAL_OPERATOR } from '../persistence/query-dsl/index.js';
import { TenantScopeQueryRejectedError } from './tenant-scope.errors.js';

/**
 * Classifies every key of a caller-controlled query input against the aggregate's FieldSchema and
 * throws {@link TenantScopeQueryRejectedError} on the first violation (design D3). Shape modelled
 * on `masked-property-query.guard.ts` but deliberately NOT shared with it: an unknown key means
 * "skip" there and "reject" here, and a policy switch on a security path is worse than two walkers.
 *
 * Every walker takes `unknown`: the REST body arrives untyped, so the DSL types describe a
 * well-formed statement, not what actually arrives. A relation is crossed only when it is in
 * `allowedRelations`, and then ONE hop: inside it only the target's own scalars are usable.
 * Scalar VALUES (the leaf operators) are left to `QueryDslValidator`.
 */
const STATEMENT_KEYS = new Set(['where', 'relations', 'order', 'aggregation', 'limit', 'offset']);
const RELATION_NODE_KEYS = new Set(['where', 'order', 'limit', 'offset']);
const AGGREGATION_KEYS = new Set(['fields', 'groupBy']);

interface Scope {
  schema: FieldSchema[];
  allowedRelations: readonly string[];
}

function reject(path: string): never {
  throw new TenantScopeQueryRejectedError({ path });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAbsent(value: unknown): value is null | undefined {
  return value === undefined || value === null;
}

function findField(schema: FieldSchema[], name: string): FieldSchema | undefined {
  return schema.find((entry) => entry.name === name);
}

/** The relation entry named `name`, only when the aggregate declared it traversable. */
function findDeclaredRelation(scope: Scope, name: string): FieldSchemaRelation | undefined {
  const field = findField(scope.schema, name);
  return field && isFieldSchemaRelation(field) && scope.allowedRelations.includes(name)
    ? field
    : undefined;
}

function findScalar(schema: FieldSchema[], name: string): FieldSchemaScalar | undefined {
  const field = findField(schema, name);
  return field && !isFieldSchemaRelation(field) ? field : undefined;
}

/**
 * Classifies one query statement (the `queryStatement` argument or the client `constraint`).
 * `path` names it in an error (`query`, `constraint`). An absent statement counts as absent.
 */
export function assertTenantScopedStatement(statement: unknown, scope: Scope, path: string): void {
  if (isAbsent(statement)) return;
  if (!isPlainObject(statement)) reject(path);

  for (const key of Object.keys(statement)) {
    if (!STATEMENT_KEYS.has(key)) reject(`${path}.${key}`);
  }

  assertWhere(statement.where, scope, `${path}.where`, 0, true);
  assertRelationsBlock(statement.relations, scope, `${path}.relations`);

  if (!isAbsent(statement.order)) {
    assertOrder(statement.order, scope, `${path}.order`, true);
  }
  assertAggregation(statement.aggregation, scope, `${path}.aggregation`);
}

/** Classifies the aggregated `field` argument of `sum`/`max`/`min` (a dot-path or one column). */
export function assertTenantScopedAggregateField(field: unknown, scope: Scope, path: string): void {
  if (typeof field !== 'string') reject(path);
  assertDotPath(field, scope, path);
}

/**
 * `relationsAllowed` is true only at the ROOT: inside a declared relation's target no relation key
 * is usable (one hop). Logical nesting is capped at {@link DEFAULT_MAX_DEPTH}; past it is rejected
 * (the validator caps the same depth, but it runs after this check and would never see it).
 */
function assertWhere(
  where: unknown,
  scope: Scope,
  path: string,
  depth: number,
  relationsAllowed: boolean,
): void {
  if (isAbsent(where)) return;
  if (depth > DEFAULT_MAX_DEPTH || !isPlainObject(where)) reject(path);

  for (const [key, value] of Object.entries(where)) {
    const keyPath = `${path}.${key}`;

    if (key === LOGICAL_OPERATOR.AND || key === LOGICAL_OPERATOR.OR) {
      if (!Array.isArray(value)) reject(keyPath);
      value.forEach((clause: unknown, index: number) =>
        assertWhere(clause, scope, `${keyPath}[${index}]`, depth + 1, relationsAllowed),
      );
      continue;
    }
    if (key === LOGICAL_OPERATOR.NOT) {
      if (!isPlainObject(value)) reject(keyPath);
      assertWhere(value, scope, keyPath, depth + 1, relationsAllowed);
      continue;
    }

    const field = findField(scope.schema, key);
    if (!field) reject(keyPath);
    if (!isFieldSchemaRelation(field)) continue;

    const relation = relationsAllowed ? findDeclaredRelation(scope, key) : undefined;
    if (!relation) reject(keyPath);
    assertWhere(
      value,
      { schema: relation.target(), allowedRelations: [] },
      keyPath,
      depth + 1,
      false,
    );
  }
}

function assertRelationsBlock(relations: unknown, scope: Scope, path: string): void {
  if (isAbsent(relations)) return;
  if (!isPlainObject(relations)) reject(path);

  for (const [name, node] of Object.entries(relations)) {
    const nodePath = `${path}.${name}`;
    const relation = findDeclaredRelation(scope, name);
    if (!relation) reject(nodePath);
    if (node === true) continue;
    if (!isPlainObject(node)) reject(nodePath);

    const target: Scope = { schema: relation.target(), allowedRelations: [] };
    for (const key of Object.keys(node)) {
      if (!RELATION_NODE_KEYS.has(key)) reject(`${nodePath}.${key}`);
    }
    assertWhere(node.where, target, `${nodePath}.where`, 1, false);
    if (!isAbsent(node.order)) {
      assertOrder(node.order, target, `${nodePath}.order`, false);
    }
  }
}

/** `dotPathAllowed` is false inside a relation node, where `order` names target scalars only. */
function assertOrder(order: unknown, scope: Scope, path: string, dotPathAllowed: boolean): void {
  if (!Array.isArray(order)) reject(path);

  order.forEach((clause: unknown, index: number) => {
    const clausePath = `${path}[${index}]`;
    if (!isPlainObject(clause)) reject(clausePath);
    if (typeof clause.field !== 'string') reject(`${clausePath}.field`);

    if (dotPathAllowed) assertDotPath(clause.field, scope, `${clausePath}.field`);
    else if (!findScalar(scope.schema, clause.field)) reject(`${clausePath}.field`);
  });
}

function assertAggregation(aggregation: unknown, scope: Scope, path: string): void {
  if (isAbsent(aggregation)) return;
  if (!isPlainObject(aggregation)) reject(path);

  for (const key of Object.keys(aggregation)) {
    if (!AGGREGATION_KEYS.has(key)) reject(`${path}.${key}`);
  }

  if (!Array.isArray(aggregation.fields)) reject(`${path}.fields`);
  aggregation.fields.forEach((entry: unknown, index: number) => {
    const entryPath = `${path}.fields[${index}]`;
    if (!isPlainObject(entry)) reject(entryPath);
    if (typeof entry.field !== 'string') reject(`${entryPath}.field`);
    assertDotPath(entry.field, scope, `${entryPath}.field`);
  });

  if (isAbsent(aggregation.groupBy)) return;
  if (!Array.isArray(aggregation.groupBy)) reject(`${path}.groupBy`);
  aggregation.groupBy.forEach((entry: unknown, index: number) => {
    if (typeof entry !== 'string') reject(`${path}.groupBy[${index}]`);
    assertDotPath(entry, scope, `${path}.groupBy[${index}]`);
  });
}

/**
 * One own scalar, or a declared relation followed by exactly one scalar of its target. Walked with
 * `indexOf` rather than a full `split`, so the work is bounded by the (at most two) segments read,
 * never by the length of a hostile path.
 */
function assertDotPath(dotPath: string, scope: Scope, path: string): void {
  const firstDot = dotPath.indexOf('.');
  const first = firstDot === -1 ? dotPath : dotPath.slice(0, firstDot);

  const field = findField(scope.schema, first);
  if (!field) reject(path);

  if (!isFieldSchemaRelation(field)) {
    if (firstDot !== -1) reject(path);
    return;
  }

  const relation = findDeclaredRelation(scope, first);
  if (!relation || firstDot === -1) reject(path);

  const second = dotPath.slice(firstDot + 1);
  if (!findScalar(relation.target(), second)) reject(path);
}
