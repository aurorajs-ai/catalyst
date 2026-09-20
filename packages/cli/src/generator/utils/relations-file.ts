/**
 * Per-BC Drizzle relations assembly file — idempotent incremental update
 * (design.md D12, tasks.md group 13).
 *
 * RQB v2's `defineRelations` must be called once per bounded context with
 * every module's `pgTable` in scope. `upsertBcRelationsFile` lets a single
 * module regeneration update only ITS entry inside the file, via ts-morph
 * AST manipulation (amendment group 13, user rationale: "the `AURORA:*`
 * markers don't add anything, the code is semantic enough on its own" — text
 * anchors are replaced by structural ones):
 *
 * 1. the barrel import bringing the module's `pgTable` into scope,
 * 2. the module's property inside the `<bc>Schema` object literal,
 * 3. the module's property inside the `defineRelations(...)` callback's
 *    returned object literal.
 *
 * Idempotent: applying the same entry twice yields identical output.
 * Applying a DIFFERENT entry for an already-registered `key` replaces its
 * property in place, leaving every other module's property untouched. A
 * module with zero relations keeps its property as an empty object literal
 * (`<key>: {}`) — the property itself is never removed, only its body is
 * emptied; this mirrors the pre-AST marker mechanism's behavior.
 *
 * EXTENSION (`generate-cross-bc-drizzle-relations`, tasks.md group 3):
 * `upsertCrossBcRelationEntry` below applies the same replace-or-insert
 * CONTRACT — but through `upsertPropertySorted`, NOT
 * `ObjectDriver.upsertProperty`: the cross-BC path needs an
 * order-independent insertion position (see that function's own comment),
 * which the shared primitive's plain append cannot give. It works over TWO
 * NEW structural anchors at the MERGED assembly point
 * (`@config/drizzle/aurora-drizzle-schema.ts`, a different file from the
 * per-BC one above) — the `crossBcRelations` const built with
 * `defineRelationsPart(auroraDrizzleSchema, (r) => ({ ... }))`, and the named
 * union override property in `auroraDrizzleRelations` that extends a
 * module's per-BC relations with its cross-BC set (design.md D1/D2). Unlike
 * `upsertBcRelationsFile`, a missing or reshaped anchor here is a REPORTED
 * no-op (`{ mutated: false, warning }`), never a throw — this file is more
 * likely to carry hand-written customization than the fully generator-owned
 * per-BC file (tasks.md 3.5).
 */

import type { ArrowFunction, CallExpression, ObjectLiteralExpression, PropertyAssignment, SourceFile } from 'ts-morph';

import { SyntaxKind } from 'ts-morph';

import { CallExpressionDriver } from '../engine/code-writer/drivers/call-expression.driver.js';
import { ImportDriver } from '../engine/code-writer/drivers/import.driver.js';
import { ObjectDriver } from '../engine/code-writer/drivers/object.driver.js';
import { toCamelCase } from './string-utils.js';

/** One relation accessor inside a module's `defineRelations` entry. */
export interface BcRelationEntry {
  /** RHS expression source, e.g. `r.many.iamRole({ from: ..., to: ... })` or `r.one.iamUser()`. */
  expression: string;
  /**
   * True when the target lives in a DIFFERENT bounded context (design.md
   * D1/D3, `generate-cross-bc-drizzle-relations`). `upsertBcRelationsFile`
   * targets a PER-BC file whose `defineRelations(<bc>Schema, ...)` cannot
   * address a foreign table — a caller feeding `buildBcRelationsModuleEntry`'s
   * output into it MUST filter these out first and route them to the merged
   * assembly point's cross-BC upsert instead. Absent/false for every
   * same-BC entry (every existing caller that never sets it).
   */
  isCrossBc?: boolean;
  /** Relation accessor name, e.g. `roles`. */
  label: string;
}

export interface BcRelationsModuleEntry {
  /** Barrel path bringing the module's `pgTable` into scope, e.g. `@app/iam/user`. */
  importPath: string;
  /** Property key shared by the `<bc>Schema` map and the `defineRelations` map, e.g. `iamUser`. */
  key: string;
  /** Relation entries for this module — empty when the module has no relationships. */
  relations: BcRelationEntry[];
  /** Table symbol imported from `importPath` and used as the schema-map value, e.g. `iamUserTable`. */
  tableSymbol: string;
}

/** Emits the initial, empty per-BC relations assembly skeleton — no marker comments. */
export function emptyBcRelationsSkeleton(boundedContextName: string): string {
  const bcCamel = toCamelCase(boundedContextName);

  return `/**
* @aurora-catalyst-generated
* @source cliter/${boundedContextName}
*/
import { defineRelations } from 'drizzle-orm';

export const ${bcCamel}Schema = {
};

export const ${bcCamel}Relations = defineRelations(${bcCamel}Schema, (r) => ({
}));
`;
}

function buildRelationsObjectLiteralText(relations: BcRelationEntry[]): string {
  if (relations.length === 0) return '{}';

  const lines = relations.map((relation) => `  ${relation.label}: ${relation.expression},`);
  return ['{', ...lines, '}'].join('\n');
}

function getBcSchemaObjectLiteralOrThrow(
  sourceFile: SourceFile,
  boundedContextCamelCase: string,
): ObjectLiteralExpression {
  const anchorName = `${boundedContextCamelCase}Schema`;
  const schemaDecl = sourceFile.getVariableDeclaration(anchorName);
  const schemaObj = schemaDecl?.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);

  if (!schemaObj) {
    throw new Error(
      `Cannot register module: ${sourceFile.getFilePath()} exists but does not export the '${anchorName}' anchor as an object literal. Restore the file or delete it so the generator can recreate it.`,
    );
  }

  return schemaObj;
}

/**
 * Extracts the object literal a `(r) => ({ ... })`-shaped arrow function
 * returns — shared by `defineRelations(...)` (per-BC file) and
 * `defineRelationsPart(...)` (cross-BC assembly block, group 3): both take
 * their relations callback as the SAME second-argument-arrow-returns-object-
 * literal shape. Handles both the parenthesized `=> ({...})` and bare
 * `=> {...}` arrow-body forms.
 */
function getSecondArgumentObjectLiteral(callExpr: CallExpression | undefined): ObjectLiteralExpression | undefined {
  const arrowFn = callExpr?.getArguments()[1]?.asKind(SyntaxKind.ArrowFunction);
  const body = arrowFn?.getBody();
  return (
    body?.asKind(SyntaxKind.ParenthesizedExpression)?.getExpression().asKind(SyntaxKind.ObjectLiteralExpression) ??
    body?.asKind(SyntaxKind.ObjectLiteralExpression)
  );
}

function getBcRelationsObjectLiteralOrThrow(
  sourceFile: SourceFile,
  boundedContextCamelCase: string,
): ObjectLiteralExpression {
  const anchorName = `${boundedContextCamelCase}Schema`;
  const defineRelationsCall = CallExpressionDriver.findCallExpression(sourceFile, 'defineRelations');
  const relationsObj = getSecondArgumentObjectLiteral(defineRelationsCall);

  if (!relationsObj) {
    throw new Error(
      `Cannot register module: ${sourceFile.getFilePath()} exists but does not call defineRelations(${anchorName}, (r) => ({ ... })) with an object-literal callback body. Restore the file or delete it so the generator can recreate it.`,
    );
  }

  return relationsObj;
}

/**
 * True when the `(r) => ({ ... })` callback's BODY actually reads the identifier `r` —
 * decided by reading the fact (golden rule 1: the YAML/generator declares, it never
 * infers), not by guessing from the SHAPE of the object literal it returns. A generated
 * entry is always a `key: {}` or `key: { label: r.many.foo(...) }` object literal, but a
 * hand-written customization next to it can read `r` through a form that shape alone
 * cannot see: a spread (`...customRelations(r)`), a non-literal initializer
 * (`legacyManual: buildLegacyManualRelations(r)`), or any other expression — the file is
 * editable by convention (`@aurora-catalyst-generated` files ARE editable), so the next
 * `catalyst generate` must not delete a parameter a hand-written line still needs.
 *
 * Walks every descendant `Identifier` of the arrow function's body whose text is `r`,
 * excluding the parameter declaration itself (its own name is an Identifier too) and an
 * identifier sitting in PROPERTY-NAME position (`r: something` would otherwise false-
 * positive on an object key that merely happens to be named `r`, not a reference to the
 * parameter).
 */
const RELATIONS_CALLBACK_PARAMETER_NAME = 'r';

function relationsCallbackBodyReadsParameter(arrowFn: ArrowFunction): boolean {
  const parameter = arrowFn.getParameters()[0];
  const parameterNameNode = parameter?.getName() === RELATIONS_CALLBACK_PARAMETER_NAME ? parameter.getNameNode() : undefined;
  const body = arrowFn.getBody();

  return body.getDescendantsOfKind(SyntaxKind.Identifier).some((identifier) => {
    if (identifier.getText() !== RELATIONS_CALLBACK_PARAMETER_NAME) return false;
    if (identifier === parameterNameNode) return false;

    const parent = identifier.getParent();
    // A shorthand property (`{ r }`) both NAMES and REFERENCES `r` — a real read, kept.
    // A non-shorthand key (`r: value`) merely happens to be named `r` — not a read.
    const isNonShorthandPropertyName =
      parent?.asKind(SyntaxKind.PropertyAssignment)?.getNameNode() === identifier;

    return !isNonShorthandPropertyName;
  });
}

/**
 * Keeps the `defineRelations(<bc>Schema, (r) => ({ ... }))` callback's
 * parameter list in sync with whether its BODY actually reads `r` —
 * declared-but-unused triggers oxlint's `no-unused-vars` the moment a
 * bounded context's every module has empty relations (measured: `northwind`,
 * `partner`, `sap-integration`). Re-evaluated on every upsert, so clearing
 * the last relation-carrying module drops the parameter again and adding
 * one back — generated OR hand-written — restores it.
 */
function syncRelationsCallbackParameter(sourceFile: SourceFile): void {
  const defineRelationsCall = CallExpressionDriver.findCallExpression(sourceFile, 'defineRelations');
  const arrowFn = defineRelationsCall?.getArguments()[1]?.asKind(SyntaxKind.ArrowFunction);
  if (!arrowFn) return;

  const needsParameter = relationsCallbackBodyReadsParameter(arrowFn);
  const hasParameter = arrowFn.getParameters().length > 0;

  if (needsParameter && !hasParameter) {
    arrowFn.addParameter({ name: 'r' });
  } else if (!needsParameter && hasParameter) {
    // Removing in place shifts remaining indices, so walk back-to-front.
    const parameters = arrowFn.getParameters();
    for (let i = parameters.length - 1; i >= 0; i--) {
      parameters[i].remove();
    }
  }
}

/**
 * Upserts one module's entry across the per-BC relations assembly file's
 * three AST anchors (import, schema-map property, relations-map property).
 * Mutates `sourceFile` in place — the caller is responsible for saving it.
 */
export function upsertBcRelationsFile(
  sourceFile: SourceFile,
  boundedContextCamelCase: string,
  entry: BcRelationsModuleEntry,
): void {
  ImportDriver.createImportItems(sourceFile, entry.importPath, [entry.tableSymbol]);

  const schemaObj = getBcSchemaObjectLiteralOrThrow(sourceFile, boundedContextCamelCase);
  ObjectDriver.upsertProperty(schemaObj, entry.key, entry.tableSymbol);

  const relationsObj = getBcRelationsObjectLiteralOrThrow(sourceFile, boundedContextCamelCase);
  ObjectDriver.upsertProperty(relationsObj, entry.key, buildRelationsObjectLiteralText(entry.relations));

  syncRelationsCallbackParameter(sourceFile);
}

// ─── Cross-BC assembly point (tasks.md group 3) ─────────────────────────

/** One cross-BC relation entry to upsert at the merged assembly point. */
export interface CrossBcRelationEntry {
  /**
   * Camel-cased bounded-context name OWNING the relation (e.g. `hub` for
   * `hubApp`) — used to reference `<bc>Relations.<ownerKey>` when building
   * (or creating for the first time) the named union override property in
   * `auroraDrizzleRelations`.
   */
  ownerBoundedContextCamelCase: string;
  /**
   * Schema-map key of the owning module — the same key inside
   * `crossBcRelations` AND the named override property in
   * `auroraDrizzleRelations`, e.g. `hubApp`.
   */
  ownerKey: string;
  /** The relation itself — same shape a per-BC entry uses. */
  relation: BcRelationEntry;
}

/** Outcome of {@link upsertCrossBcRelationEntry}. */
export interface CrossBcAssemblyUpsertResult {
  /** True when the source file was mutated. */
  mutated: boolean;
  /**
   * Present, and `mutated` is always `false`, when an anchor could not be
   * safely located — a reshaped or missing assembly file. Names the anchor
   * that failed so the caller can report it (tasks.md 3.5): never a clobber,
   * never a throw.
   */
  warning?: string;
}

/**
 * Resolves the `crossBcRelations = defineRelationsPart(auroraDrizzleSchema,
 * (r) => ({ ... }))` object literal by structural anchor — mirrors
 * `getDrizzleAggregationObjectLiteral` (code-writer.ts)'s warn-and-skip
 * safety valve rather than `getBcRelationsObjectLiteralOrThrow`'s throw: this
 * file is far more likely to carry hand-written customization than the
 * fully generator-owned per-BC relations file.
 */
function getCrossBcRelationsObjectLiteral(sourceFile: SourceFile): ObjectLiteralExpression | undefined {
  const declaration = sourceFile.getVariableDeclaration('crossBcRelations');
  const callExpr = declaration?.getInitializerIfKind(SyntaxKind.CallExpression);
  if (!callExpr || callExpr.getExpression().getText() !== 'defineRelationsPart') return undefined;

  return getSecondArgumentObjectLiteral(callExpr);
}

/** Resolves the top-level `auroraDrizzleRelations` object literal by structural anchor. */
function getAuroraDrizzleRelationsObjectLiteral(sourceFile: SourceFile): ObjectLiteralExpression | undefined {
  const declaration = sourceFile.getVariableDeclaration('auroraDrizzleRelations');
  return declaration?.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
}

/**
 * Upserts a named property at a POSITION-INDEPENDENT location: alphabetical
 * order among the object's existing NAMED properties (spread elements are
 * never a match target, so they stay wherever they already are — always
 * before every named property in this file's shape). Replaces in place when
 * `key` is already registered, exactly like `ObjectDriver.upsertProperty`.
 *
 * Order-independence is an ACCEPTANCE PROPERTY for the cross-BC assembly
 * point specifically (design.md D4, tasks.md 5.3/5.4): "generate A then B"
 * and "generate B then A" MUST converge to a byte-identical file. A plain
 * append (`ObjectDriver.upsertProperty`'s default, correct for every OTHER
 * caller in this file) places a NEW property wherever generation happened to
 * reach it first — which is exactly what generation ORDER must not affect
 * here. Deterministic sort order is what makes two different orderings
 * converge to the same text.
 */
function upsertPropertySorted(
  obj: ObjectLiteralExpression,
  key: string,
  initializerText: string,
): void {
  const existing = obj.getProperty(key) as PropertyAssignment | undefined;
  if (existing) {
    existing.setInitializer(initializerText);
    return;
  }

  const properties = obj.getProperties();
  const insertIndex = properties.findIndex((prop) => {
    const name = prop.asKind(SyntaxKind.PropertyAssignment)?.getName();
    return name !== undefined && name > key;
  });

  if (insertIndex === -1) {
    obj.addPropertyAssignment({ initializer: initializerText, name: key });
  } else {
    obj.insertPropertyAssignment(insertIndex, { initializer: initializerText, name: key });
  }
}

/**
 * Gets a NESTED object-literal property of `obj` by `key`, creating it as an
 * empty object literal (`{}`) when absent, at the SAME alphabetical,
 * order-independent position {@link upsertPropertySorted} uses. Returns
 * `undefined` — never clobbers — when the property already exists but is
 * not a plain object literal (a reshaped, hand-edited value the helper
 * cannot safely anchor).
 */
function getOrCreateNestedObjectProperty(obj: ObjectLiteralExpression, key: string): ObjectLiteralExpression | undefined {
  const existing = obj.getProperty(key) as PropertyAssignment | undefined;
  if (existing) return existing.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);

  upsertPropertySorted(obj, key, '{}');
  const added = obj.getProperty(key) as PropertyAssignment;
  return added.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
}

/**
 * Deterministic text for the named union override property in
 * `auroraDrizzleRelations` — ALWAYS both spreads (design.md D2, spec.md "a
 * module's own-BC entries and its cross-BC entries do not overwrite each
 * other"), regardless of how many cross-BC relations `ownerKey` carries: the
 * per-label content lives entirely in `crossBcRelations`, upserted
 * separately, so this shape never needs to change once created for a given
 * `ownerKey` — which is also what makes re-upserting it idempotent.
 */
function buildCrossBcOverridePropertyText(ownerBoundedContextCamelCase: string, ownerKey: string): string {
  const bcRelationsVar = `${ownerBoundedContextCamelCase}Relations`;

  return [
    '{',
    `    ...${bcRelationsVar}.${ownerKey},`,
    '    relations: {',
    `      ...${bcRelationsVar}.${ownerKey}.relations,`,
    `      ...crossBcRelations.${ownerKey}.relations,`,
    '    },',
    '  }',
  ].join('\n');
}

/**
 * Upserts one cross-BC relation entry at the merged assembly point
 * (design.md D1/D2, tasks.md group 3): the property inside `crossBcRelations`
 * (nested — owner module key, then relation label) AND the named union
 * override property in `auroraDrizzleRelations` that extends the owner
 * module's per-BC relations with the cross-BC set. Idempotent by construction
 * (`upsertPropertySorted`, same replace-in-place semantics as
 * `ObjectDriver.upsertProperty`, PLUS an order-independent insertion position
 * for a NEW property — design.md D4, tasks.md 5.3/5.4: applying the same
 * entry twice yields identical output; a different entry for a registered
 * `ownerKey`/label pair replaces that property in place, touching no sibling
 * property; and TWO entries upserted in either order converge to the SAME
 * file, because a never-before-seen key always lands in the same
 * alphabetical slot regardless of which one was upserted first.
 *
 * Never clobbers, never throws: when either anchor cannot be safely located
 * as a plain object literal, nothing is mutated and the returned `warning`
 * names the anchor that failed (tasks.md 3.5). Mutates `sourceFile` in place
 * only when `mutated` is `true` — the caller is responsible for saving it.
 */
export function upsertCrossBcRelationEntry(
  sourceFile: SourceFile,
  entry: CrossBcRelationEntry,
): CrossBcAssemblyUpsertResult {
  const crossBcRelationsObj = getCrossBcRelationsObjectLiteral(sourceFile);
  if (!crossBcRelationsObj) {
    return {
      mutated: false,
      warning: `Cannot upsert cross-BC relation: 'crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({ ... }))' is not an anchorable inline object literal in ${sourceFile.getFilePath()}.`,
    };
  }

  const auroraDrizzleRelationsObj = getAuroraDrizzleRelationsObjectLiteral(sourceFile);
  if (!auroraDrizzleRelationsObj) {
    return {
      mutated: false,
      warning: `Cannot upsert cross-BC relation: 'auroraDrizzleRelations' is not an anchorable inline object literal in ${sourceFile.getFilePath()}.`,
    };
  }

  const ownerCrossBcObj = getOrCreateNestedObjectProperty(crossBcRelationsObj, entry.ownerKey);
  if (!ownerCrossBcObj) {
    return {
      mutated: false,
      warning: `Cannot upsert cross-BC relation: 'crossBcRelations.${entry.ownerKey}' exists but is not a plain object literal in ${sourceFile.getFilePath()}.`,
    };
  }

  upsertPropertySorted(ownerCrossBcObj, entry.relation.label, entry.relation.expression);
  upsertPropertySorted(
    auroraDrizzleRelationsObj,
    entry.ownerKey,
    buildCrossBcOverridePropertyText(entry.ownerBoundedContextCamelCase, entry.ownerKey),
  );

  return { mutated: true };
}
