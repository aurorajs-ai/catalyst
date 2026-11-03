import { InternalServerErrorException } from '@nestjs/common';
import type { QueryStatement } from '../../../../domain/persistence/index.js';
import { DEFAULT_MAX_DEPTH } from '../../../../domain/persistence/query-dsl/index.js';
// Deep leaf imports, never the `modules/type-handlers` barrel: same import-cycle reason as
// `drizzle-base.repository.ts` (a barrel import here only fails at boot, as a DI crash).
import {
  getAggregateNameForSchema,
  getRegisteredSchema,
} from '../../../../modules/type-handlers/masked-properties/masked-property-registry.js';
import {
  FieldSchema,
  isFieldSchemaRelation,
} from '../../../../modules/type-handlers/shared/type-handler.types.js';
import type { DrizzleRelationsContext } from '../drizzle.criteria.js';
import { RelationNotQueryableError } from './relation-not-queryable.error.js';

interface DrizzleRelationLike {
  targetTableName?: string;
}
type DrizzleRelationsMap = Record<string, DrizzleRelationLike>;
type DrizzleTablesRelations = Record<string, { relations?: DrizzleRelationsMap }>;

/** Where the walk currently stands: the declared schema and the Drizzle table it runs beside. */
interface WalkFrame {
  /** `undefined` for an aggregate with no registered `FieldSchema` (design D4). */
  schema: FieldSchema[] | undefined;
  aggregateName: string;
  /** `undefined` when the connection has no relations registry or the hop is unknown to Drizzle. */
  drizzleRelations: DrizzleRelationsMap | undefined;
  /** Client path of this frame (`children.owner`), `''` at the root. */
  path: string;
}

/**
 * Rejects a query statement that traverses a relation the aggregate's `FieldSchema` does not
 * declare, at any depth. `@Format` and the masked-property guard only know the `FieldSchema`, so a
 * relation that exists in the Drizzle registry but not there carries rows past both — raw and
 * unmasked.
 *
 * A relation reference is a key of `relations`, a key of `where` that is a Drizzle relation of the
 * table it applies to, or any non-final segment of an `order` / `aggregation` dot-path. Columns
 * the `FieldSchema` omits (`rowId`) are not relation references and stay filterable.
 *
 * An aggregate with no registered `FieldSchema` fails closed with a 500 the moment a relation is
 * referenced: there is nothing to check against, and the omission is a wiring defect, never the
 * caller's fault. A statement with no relation reference is unaffected.
 *
 * Takes `unknown`-shaped input and skips what it cannot walk, so a malformed statement reaches
 * `QueryDslValidator`'s own path-annotated error. Work is bounded by {@link DEFAULT_MAX_DEPTH},
 * never by the length of a dot-path.
 *
 * @rule BR-TOOLS-CUSTOM-FIELD-007
 * @rule BR-IAM-USER-016
 */
export function assertRelationsDeclaredInFieldSchema(
  aggregateName: string,
  queryStatement: QueryStatement | undefined,
  relationsContext: DrizzleRelationsContext | undefined,
): void {
  if (!isWalkableObject(queryStatement)) return;

  const root: WalkFrame = {
    schema: getRegisteredSchema(aggregateName),
    aggregateName,
    drizzleRelations: relationsContext?.tableRelations as DrizzleRelationsMap | undefined,
    path: '',
  };
  const tablesRelations = relationsContext?.tablesRelations as DrizzleTablesRelations | undefined;

  walkWhere(queryStatement.where, root, tablesRelations, 0);
  walkOrder(queryStatement.order, root);
  walkAggregation(queryStatement.aggregation, root);
  walkRelations(queryStatement.relations, root, tablesRelations, 0);
}

// An array is not a DSL block: walking it would read the indexes as relation names and answer
// with this check's error before the validator's own path-annotated one.
function isWalkableObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStringProperty(value: unknown, key: string): string | undefined {
  if (!isWalkableObject(value)) return undefined;
  const property = value[key];
  return typeof property === 'string' ? property : undefined;
}

function joinPath(prefix: string, segment: string): string {
  return prefix === '' ? segment : `${prefix}.${segment}`;
}

// Own-property check: a client key such as `constructor` must not read an inherited member.
function hasOwn(map: DrizzleRelationsMap | undefined, key: string): map is DrizzleRelationsMap {
  return map !== undefined && Object.prototype.hasOwnProperty.call(map, key);
}

/**
 * Resolves a relation reference to its declaration or throws: 500 when the aggregate has no schema
 * at all, 400 when the schema does not declare `name` as a relation. Returns the child frame.
 */
function descend(
  name: string,
  frame: WalkFrame,
  tablesRelations: DrizzleTablesRelations | undefined,
): WalkFrame {
  const path = joinPath(frame.path, name);

  if (!frame.schema) {
    throw new InternalServerErrorException(
      `Aggregate "${frame.aggregateName}" has no registered FieldSchema, so relation "${path}" ` +
        'cannot be checked. Register the aggregate in the FieldSchema registry.',
    );
  }

  const field = frame.schema.find((entry) => entry.name === name);
  if (!field || !isFieldSchemaRelation(field)) {
    throw new RelationNotQueryableError({ relation: path, aggregate: frame.aggregateName });
  }

  const schema = field.target();
  const targetTable = hasOwn(frame.drizzleRelations, name)
    ? frame.drizzleRelations[name].targetTableName
    : undefined;

  return {
    schema,
    aggregateName: getAggregateNameForSchema(schema) ?? frame.aggregateName,
    drizzleRelations: targetTable ? tablesRelations?.[targetTable]?.relations : undefined,
    path,
  };
}

/**
 * A `where` key is a relation only when the Drizzle registry of the current table says so: the
 * `FieldSchema` alone cannot tell an omitted column (`rowId`) from a relation. Without a registry a
 * relation filter cannot compile at all, so there is nothing to classify.
 */
function walkWhere(
  where: unknown,
  frame: WalkFrame,
  tablesRelations: DrizzleTablesRelations | undefined,
  depth: number,
): void {
  if (depth > DEFAULT_MAX_DEPTH) return;
  if (!isWalkableObject(where)) return;

  for (const [key, value] of Object.entries(where)) {
    if (key === 'and' || key === 'or') {
      if (!Array.isArray(value)) continue;
      for (const nested of value) walkWhere(nested, frame, tablesRelations, depth + 1);
      continue;
    }
    if (key === 'not') {
      walkWhere(value, frame, tablesRelations, depth + 1);
      continue;
    }
    if (!hasOwn(frame.drizzleRelations, key)) continue;

    walkWhere(value, descend(key, frame, tablesRelations), tablesRelations, depth + 1);
  }
}

function walkRelations(
  relationsBlock: unknown,
  frame: WalkFrame,
  tablesRelations: DrizzleTablesRelations | undefined,
  depth: number,
): void {
  if (depth > DEFAULT_MAX_DEPTH) return;
  if (!isWalkableObject(relationsBlock)) return;

  for (const [name, node] of Object.entries(relationsBlock)) {
    const child = descend(name, frame, tablesRelations);
    if (!isWalkableObject(node)) continue;

    walkWhere(node.where, child, tablesRelations, depth + 1);
    walkRelations(node.relations, child, tablesRelations, depth + 1);
  }
}

function walkOrder(order: unknown, frame: WalkFrame): void {
  if (!Array.isArray(order)) return;
  for (const clause of order) {
    const field = readStringProperty(clause, 'field');
    if (field !== undefined) walkDotPath(field, frame);
  }
}

function walkAggregation(aggregation: unknown, frame: WalkFrame): void {
  if (!isWalkableObject(aggregation)) return;

  if (Array.isArray(aggregation.fields)) {
    for (const aggregateField of aggregation.fields) {
      const field = readStringProperty(aggregateField, 'field');
      if (field !== undefined) walkDotPath(field, frame);
    }
  }
  if (Array.isArray(aggregation.groupBy)) {
    for (const groupByField of aggregation.groupBy) {
      if (typeof groupByField === 'string') walkDotPath(groupByField, frame);
    }
  }
}

/**
 * Every segment but the last is a relation by DSL definition. Walks with `indexOf` instead of
 * `split('.')` so the work is bounded by {@link DEFAULT_MAX_DEPTH} hops, not by the path length: a
 * 100 kB path repeating a self-referential relation must not cost O(path) or exhaust the stack. A
 * path deeper than the cap cannot be translated to SQL, so stopping there is not a fail-open.
 */
function walkDotPath(dotPath: string, frame: WalkFrame): void {
  let current = frame;
  let cursor = 0;

  for (let hop = 0; hop <= DEFAULT_MAX_DEPTH; hop += 1) {
    const nextDot = dotPath.indexOf('.', cursor);
    if (nextDot === -1) return; // the final segment is a column, not a relation

    // Dot-paths are classified by the FieldSchema alone: no Drizzle registry is needed.
    current = descend(dotPath.slice(cursor, nextDot), current, undefined);
    cursor = nextDot + 1;
  }
}
