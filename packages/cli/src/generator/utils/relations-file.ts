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
 */

import type { ObjectLiteralExpression, SourceFile } from 'ts-morph';

import { SyntaxKind } from 'ts-morph';

import { CallExpressionDriver } from '../engine/code-writer/drivers/call-expression.driver.js';
import { ImportDriver } from '../engine/code-writer/drivers/import.driver.js';
import { ObjectDriver } from '../engine/code-writer/drivers/object.driver.js';
import { toCamelCase } from './string-utils.js';

/** One relation accessor inside a module's `defineRelations` entry. */
export interface BcRelationEntry {
  /** RHS expression source, e.g. `r.many.iamRole({ from: ..., to: ... })` or `r.one.iamUser()`. */
  expression: string;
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

function getBcRelationsObjectLiteralOrThrow(
  sourceFile: SourceFile,
  boundedContextCamelCase: string,
): ObjectLiteralExpression {
  const anchorName = `${boundedContextCamelCase}Schema`;
  const defineRelationsCall = CallExpressionDriver.findCallExpression(sourceFile, 'defineRelations');

  const arrowFn = defineRelationsCall
    ?.getArguments()[1]
    ?.asKind(SyntaxKind.ArrowFunction);
  const body = arrowFn?.getBody();
  const relationsObj =
    body?.asKind(SyntaxKind.ParenthesizedExpression)?.getExpression().asKind(SyntaxKind.ObjectLiteralExpression) ??
    body?.asKind(SyntaxKind.ObjectLiteralExpression);

  if (!relationsObj) {
    throw new Error(
      `Cannot register module: ${sourceFile.getFilePath()} exists but does not call defineRelations(${anchorName}, (r) => ({ ... })) with an object-literal callback body. Restore the file or delete it so the generator can recreate it.`,
    );
  }

  return relationsObj;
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
}
