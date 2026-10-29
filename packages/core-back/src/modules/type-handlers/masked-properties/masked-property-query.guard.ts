import type { QueryStatement } from '../../../domain/persistence/query-dsl/index.js';
import { DEFAULT_MAX_DEPTH } from '../../../domain/persistence/query-dsl/index.js';
/**
 * Every depth cap in this file reuses {@link DEFAULT_MAX_DEPTH} — the SAME constant
 * `QueryDslValidator` falls back to. That is a coupling BY CONVENTION, not by construction: this
 * guard runs at the repository hook seam, BEFORE `DrizzleCriteria.implements()` calls
 * `QueryDslValidator.validate()`, and it has no access to whatever `maxDepth` a given call site
 * might eventually pass to that validator. Today `DrizzleCriteria.implements()` always calls
 * `QueryDslValidator.validate(queryStatement ?? {})` with no `options` argument, so the two stay
 * equal in practice — but if a call site ever threaded a custom `maxDepth` through, this guard
 * would silently keep enforcing the DEFAULT one instead of the configured one, either rejecting a
 * statement the validator would accept or under-guarding one nested deeper than this cap. There is
 * no shared config object today; a future one should replace this comment, not just note it.
 */
import {
  FieldSchema,
  FieldSchemaScalar,
  isFieldSchemaRelation,
} from '../shared/type-handler.types.js';
import { exemptionCovers, MaskedPropertyQueryExemption } from './masked-property-exemption.js';
import { MaskedPropertyQueryError } from './masked-property-query.error.js';
import {
  getAggregateNameForSchema,
  getRegisteredSchema,
  isMaskedPropertyType,
} from './masked-property-registry.js';

/**
 * Resolves the aggregate name a relation's target schema is registered under, falling back to
 * `currentAggregateName` when the target has no registry entry of its own (the residual the spec's
 * "guarantee is scoped" section names — a repository with no field schema of its own). Every walker
 * below calls this the moment it crosses a `field.target()` hop, so the aggregate name checked
 * against the exemption — and reported in a thrown error — is always the one that OWNS the schema
 * currently being walked, never the aggregate the walk started from.
 */
function resolveOwningAggregateName(
  targetSchema: FieldSchema[],
  currentAggregateName: string,
): string {
  return getAggregateNameForSchema(targetSchema) ?? currentAggregateName;
}

/**
 * Every walker below takes `unknown` rather than the DSL's own block types, and narrows with these
 * two helpers. That is deliberate: this guard runs on the repository hook seam, which sees the
 * statement BEFORE `QueryDslValidator.validate`, and the REST body arrives untyped with no
 * `ValidationPipe` — so the DSL types describe what a WELL-FORMED statement looks like, not what
 * actually arrives. A block whose TYPE diverges from what the DSL declares (`order` not an array,
 * `relations` node `null`, an `aggregation` with no `fields` array, …) falls THROUGH this guard
 * untouched, so the caller gets the validator's own path-annotated `QueryDslError` for it, never an
 * anonymous `TypeError` raised inside one of these loops.
 *
 * That guarantee is narrower than "every unrecognized shape reaches the validator's error," and
 * this file does NOT close the gap — closing it would mean re-implementing the criteria layer's
 * field/relation resolution here, which is exactly the schema-aware general input validation this
 * guard is not meant to become (it enforces ONE thing: no reference to a masked property). A key
 * that is a STRING in the right place but names no real field or relation — a dot-path used as a
 * literal `where` key (`{ "accessToken.token": { iLike: … } }`) or a `groupBy` entry naming a
 * relation chain that does not exist (`"accessToken.accessToken.token"`) — is exactly this shape:
 * `QueryDslValidator` is schema-agnostic (see the capability's own requirement), so it cannot tell
 * that key apart from a real one and accepts the statement; this guard's own `schema.find` /
 * dot-path walk then also finds no match and skips it (nothing to reject — no known field means no
 * known MASKED field either); the statement proceeds to `DrizzleCriteria`, which fails resolving the
 * unknown column/relation with its own generic error — not a `QueryDslError`, not this guard's
 * `MaskedPropertyQueryError`, and not annotated with the offending path. That response is a plain
 * 500 today, same as any other unresolvable-field statement a caller could send with no masked
 * property involved at all; it carries no oracle (a matching and non-matching such key produce the
 * identical failure) and is a pre-existing gap in the criteria layer's own error handling, not one
 * this guard introduces or is positioned to close.
 */
function isWalkableObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readStringProperty(value: unknown, key: string): string | undefined {
  if (!isWalkableObject(value)) return undefined;

  const property = value[key];
  return typeof property === 'string' ? property : undefined;
}

/**
 * The single entry point of the masked-property query guard (design D1). Called from every
 * `composeStatement*Hook` / `countStatementPaginateHook` default AND from every write path that
 * accepts a `queryStatement`/`constraint`, through
 * `DrizzleRepositoryBase.assertQueryAvoidsMaskedProperties`. Walks the FULLY MERGED statement's
 * `where`, `order`, `aggregation`, and `relations` blocks and throws {@link MaskedPropertyQueryError}
 * the first time it finds a reference to a `secret`/`password` property the exemption does not
 * cover.
 *
 * An `aggregateName` with no registered `FieldSchema` is not walked at all. The application
 * registers EVERY aggregate (a masked property is reachable by relation from a parent that
 * declares none), so that branch is reached only by an aggregate the application never declared —
 * and the D5 contract test fails CI when one appears.
 */
export function assertNoMaskedPropertyReferences(
  aggregateName: string,
  queryStatement: QueryStatement | undefined,
  exemption?: MaskedPropertyQueryExemption,
): void {
  const schema = getRegisteredSchema(aggregateName);
  if (!schema || !queryStatement) return;

  assertWhereClauseSafe(queryStatement.where, schema, aggregateName, exemption, 0);
  if (Array.isArray(queryStatement.order)) {
    for (const clause of queryStatement.order) {
      const field = readStringProperty(clause, 'field');
      if (field === undefined) continue;
      assertDotPathSafe(field, schema, aggregateName, exemption);
    }
  }
  assertAggregationSafe(queryStatement.aggregation, schema, aggregateName, exemption);
  assertRelationsBlockSafe(queryStatement.relations, schema, aggregateName, exemption, 0);
}

function assertPropertyNotMasked(
  field: FieldSchemaScalar,
  aggregateName: string,
  exemption: MaskedPropertyQueryExemption | undefined,
): void {
  if (!isMaskedPropertyType(field.type)) return;
  if (exemptionCovers(exemption, aggregateName, field.name)) return;

  throw new MaskedPropertyQueryError({ property: field.name, aggregate: aggregateName });
}

/**
 * Resolves a top-level `order.field` / `aggregation.fields[].field` / `aggregation.groupBy[]`
 * entry, which MAY be a dot-path into a to-one relation (`'user.password'`) — see the DSL's own
 * "order — dot-path rules". A bare relation name with no further segment is not a leaf column and
 * is skipped; anything the schema does not recognize is left to the DSL/criteria layer, not this
 * guard's concern.
 *
 * ITERATIVE and depth-capped, measured on a real self-referential relation (`IamTenant.parent`
 * targets `IamTenantFieldSchema`; the mutual `IamUser.account` / `IamAccount.user` pair is the same
 * shape). A recursive version that re-split the remainder each frame turned
 * `order: [{ field: 'parent.parent.…….name' }]` inside one 100 kB body into thousands of stack
 * frames plus quadratic string work: a `RangeError` surfaced as a generic 500, and cheap CPU
 * amplification for a caller holding nothing but that module's `get` permission.
 *
 * The work is bounded by {@link DEFAULT_MAX_DEPTH}, NOT by the length of the path — which is why
 * this walks with `indexOf` instead of splitting first. A `split('.')` over the whole string would
 * still be O(path length) even with the loop capped, and the spec sentence this implements
 * ("SHALL stay bounded by the recursion maximum, not by the length of the path") would be a claim
 * the code did not honour. At most `DEFAULT_MAX_DEPTH + 1` segments are ever read.
 *
 * The cap is not a fail-open: the criteria layer resolves a dot-path order clause of at most TWO
 * relation hops. A to-one order path resolves exactly ONE hop in the core builder
 * (`relationNameFromField` takes everything before the FIRST dot as the relation name and
 * `resolveColumn` treats the remainder as a bare column on the joined table); `DrizzleCriteria`'s
 * scoped to-many order path (design `i18n-table-search-and-sort` D5) additionally accepts the shape
 * "at most one to-one hop, then one to-many hop, then a column" — e.g. `country.countryI18n.name` —
 * compiled as a correlated subquery, never a join, so it still never duplicates parent rows. A path
 * deeper than two relation hops cannot be translated to SQL by either path. Everything past that
 * cannot-execute point is defence in depth over a shape no translator accepts.
 */
function assertDotPathSafe(
  dotPath: string,
  schema: FieldSchema[],
  aggregateName: string,
  exemption: MaskedPropertyQueryExemption | undefined,
): void {
  let currentSchema = schema;
  let currentAggregateName = aggregateName;
  let cursor = 0;

  // DEFAULT_MAX_DEPTH relation hops, plus the leaf column they lead to.
  for (let segmentIndex = 0; segmentIndex <= DEFAULT_MAX_DEPTH; segmentIndex += 1) {
    const nextDot = dotPath.indexOf('.', cursor);
    const segment = nextDot === -1 ? dotPath.slice(cursor) : dotPath.slice(cursor, nextDot);

    const field = currentSchema.find((entry) => entry.name === segment);
    if (!field) return;

    if (!isFieldSchemaRelation(field)) {
      assertPropertyNotMasked(field, currentAggregateName, exemption);
      return;
    }
    if (nextDot === -1) return; // a bare relation name is not a leaf column

    currentSchema = field.target();
    currentAggregateName = resolveOwningAggregateName(currentSchema, currentAggregateName);
    cursor = nextDot + 1;
  }
}

/**
 * Walks a `WhereClause` tree: `and`/`or` fan out over nested clauses, `not` recurses into its
 * single nested clause, a relation key recurses into the relation's target schema (an EXISTS
 * filter on the parent, per the DSL's orthogonality rule), and any other key is checked as a
 * direct predicate against `schema`. Depth-capped at {@link DEFAULT_MAX_DEPTH} — the SAME bound the
 * DSL validator applies — so a maliciously deep statement cannot exhaust this guard even though it
 * runs BEFORE that validator (the hook seam sees the statement first).
 */
function assertWhereClauseSafe(
  where: unknown,
  schema: FieldSchema[],
  aggregateName: string,
  exemption: MaskedPropertyQueryExemption | undefined,
  depth: number,
): void {
  if (depth > DEFAULT_MAX_DEPTH) return;
  if (!isWalkableObject(where)) return;

  for (const [key, value] of Object.entries(where)) {
    if (key === 'and' || key === 'or') {
      if (!Array.isArray(value)) continue;
      for (const nested of value) {
        assertWhereClauseSafe(nested, schema, aggregateName, exemption, depth + 1);
      }
      continue;
    }
    if (key === 'not') {
      assertWhereClauseSafe(value, schema, aggregateName, exemption, depth + 1);
      continue;
    }

    const field = schema.find((entry) => entry.name === key);
    if (!field) continue;

    if (isFieldSchemaRelation(field)) {
      const targetSchema = field.target();
      const targetAggregateName = resolveOwningAggregateName(targetSchema, aggregateName);
      assertWhereClauseSafe(value, targetSchema, targetAggregateName, exemption, depth + 1);
      continue;
    }

    assertPropertyNotMasked(field, aggregateName, exemption);
  }
}

function assertAggregationSafe(
  aggregation: unknown,
  schema: FieldSchema[],
  aggregateName: string,
  exemption: MaskedPropertyQueryExemption | undefined,
): void {
  if (!isWalkableObject(aggregation)) return;

  if (Array.isArray(aggregation.fields)) {
    for (const aggregateField of aggregation.fields) {
      // `field` selects the stored column — checked. `as` only NAMES the output key and discloses
      // nothing on its own (spec: "An alias named after a masked property is allowed"), so it is
      // deliberately never inspected here.
      const field = readStringProperty(aggregateField, 'field');
      if (field === undefined) continue;
      assertDotPathSafe(field, schema, aggregateName, exemption);
    }
  }
  if (Array.isArray(aggregation.groupBy)) {
    for (const groupByField of aggregation.groupBy) {
      if (typeof groupByField !== 'string') continue;
      assertDotPathSafe(groupByField, schema, aggregateName, exemption);
    }
  }
}

/**
 * Walks the `relations` block: for each relation name resolvable on `schema`, checks that
 * relation node's OWN `where` (children-filter, recursing into the target schema) and OWN `order`
 * (never a dot-path inside a relation node, per the DSL), then recurses into any nested
 * `relations`. `node === true` (load with no shaping) carries nothing to check.
 */
function assertRelationsBlockSafe(
  relationsBlock: unknown,
  schema: FieldSchema[],
  aggregateName: string,
  exemption: MaskedPropertyQueryExemption | undefined,
  depth: number,
): void {
  if (depth > DEFAULT_MAX_DEPTH) return;
  if (!isWalkableObject(relationsBlock)) return;

  for (const [relationName, node] of Object.entries(relationsBlock)) {
    const field = schema.find((entry) => entry.name === relationName);
    if (!field || !isFieldSchemaRelation(field)) continue;
    if (!isWalkableObject(node)) continue;

    const targetSchema = field.target();
    const targetAggregateName = resolveOwningAggregateName(targetSchema, aggregateName);

    assertWhereClauseSafe(node.where, targetSchema, targetAggregateName, exemption, depth + 1);
    if (Array.isArray(node.order)) {
      for (const clause of node.order) {
        const clauseField = readStringProperty(clause, 'field');
        if (clauseField === undefined) continue;

        const orderField = targetSchema.find((entry) => entry.name === clauseField);
        if (orderField && !isFieldSchemaRelation(orderField)) {
          assertPropertyNotMasked(orderField, targetAggregateName, exemption);
        }
      }
    }
    assertRelationsBlockSafe(
      node.relations,
      targetSchema,
      targetAggregateName,
      exemption,
      depth + 1,
    );
  }
}
