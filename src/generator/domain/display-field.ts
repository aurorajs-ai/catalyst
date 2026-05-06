/**
 * Helpers for `front.displayField` and `front.templateDisplayField` schema
 * attributes. These resolve the human-readable display label of an aggregate
 * to a property reference (for the simple case) or to a composed template
 * fragment (for the composite case).
 *
 * Used by the list-component template (delete confirmation toast) and the
 * columns template (FK auto-include accessor + cell). See `add-front-display-field`
 * change archive for the rationale.
 */

import type { ModuleDefinitionSchema } from './model.js';

/**
 * Resolve the single-field display reference for an aggregate.
 *
 * @param schema  the aggregate's module definition schema
 * @returns the property name (default `'name'` if none declared)
 */
export const getDisplayFieldRef = (schema: ModuleDefinitionSchema): string =>
  schema.front?.displayField ?? 'name';

/**
 * Compose a JS template-string fragment that renders the aggregate's display
 * label using its `templateDisplayField` (when declared) or its `displayField`
 * (otherwise).
 *
 * The template grammar is: `{<identifier>}` where `<identifier>` matches
 * `[a-zA-Z_$][a-zA-Z0-9_$]*` (a valid JS identifier). Anything else inside
 * the template is literal text and is emitted verbatim.
 *
 * @param schema   the aggregate's module definition schema
 * @param rowExpr  the row reference expression to substitute into placeholders
 *                 (e.g. `'row'`, `'this.userToDelete()'`, `'permission'`)
 * @returns a string suitable for emission inside a JS template-string literal
 *          (the caller wraps it with `\`...\`` or interpolates as needed)
 *
 * Examples (with `rowExpr = 'row'`):
 *   - schema with no displayField, no templateDisplayField → `'${row.name}'`
 *   - schema with displayField='email', no template → `'${row.email}'`
 *   - schema with templateDisplayField='{code} - {name}' → `'${row.code} - ${row.name}'`
 *   - schema with templateDisplayField='Plan: {planId}' → `'Plan: ${row.planId}'`
 *   - schema with templateDisplayField='{not.a.field}' → `'{not.a.field}'` (literal)
 *   - schema with templateDisplayField='{}' → `'{}'` (literal — empty braces)
 */
export const getTemplateDisplayFieldExpr = (
  schema: ModuleDefinitionSchema,
  rowExpr: string,
): string => {
  const template = schema.front?.templateDisplayField;

  // No template declared → render the displayField directly.
  if (!template) {
    return `\${${rowExpr}.${getDisplayFieldRef(schema)}}`;
  }

  // Substitute `{identifier}` with `${rowExpr.identifier}` literal text.
  // Non-matching braces (`{}`, `{not.a.field}`, `{123invalid}`) are left as-is.
  const identifierPattern = /\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g;

  return template.replace(identifierPattern, (_match, identifier: string) => {
    return `\${${rowExpr}.${identifier}}`;
  });
};
