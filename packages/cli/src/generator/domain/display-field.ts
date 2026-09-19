/**
 * Helpers for the `front.displayField` schema attribute.
 *
 * `front.displayField` carries the human-readable display label of an
 * aggregate and accepts two shapes (auto-detected at codegen time):
 *   - **Identifier shape**: a bare JS identifier (matches
 *     `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/`) naming a single property —
 *     e.g. `'email'`. Returned as-is for accessor-fn / accessor-key
 *     emission and property access.
 *   - **Template shape**: an interpolation template containing one or
 *     more `{<identifier>}` placeholders — e.g. `'{code} - {name}'`.
 *     Substituted with `<rowExpr>.<identifier>` when composing a
 *     template-string fragment. Non-matching segments (including `{}`,
 *     `{not.a.field}`, `{123invalid}`) emit verbatim.
 *
 * Default (unset) → `'name'` (identifier shape).
 *
 * Used by the list-component template (delete confirmation toast), the
 * columns template (FK auto-include accessor), and the cross-schema
 * resolver. See `openspec/specs/frontend-module-generator/spec.md` →
 * "Schema — `front.displayField` attribute".
 */

import type { ModuleDefinitionSchema } from './model.js';

/**
 * Discriminated union classifying a `displayField` value as an identifier
 * (single property name) or a template (interpolation pattern).
 */
export type DisplayFieldRef =
  | { field: string; kind: 'identifier' }
  | { kind: 'template'; template: string };

const IDENTIFIER_RE = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
const PLACEHOLDER_GLOBAL_RE = /\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g;
const PLACEHOLDER_FIRST_RE = /\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/;

/**
 * Classify the aggregate's `front.displayField` as identifier or template
 * shape. Default (unset) → `{ kind: 'identifier', field: 'name' }`.
 */
export const getDisplayField = (
  schema: ModuleDefinitionSchema,
): DisplayFieldRef => {
  const value = schema.front?.displayField;
  if (value === undefined) {
    const hasNameProperty = schema.aggregateProperties.some(
      (p) => p.name === 'name',
    );
    if (!hasNameProperty) {
      console.warn(
        `[display-field] ${schema.boundedContextName}/${schema.aggregateName}: no "name" property found and no front.displayField declared. ` +
          `Falling back to "id" as the display field. ` +
          `Declare front.displayField in the aurora.yaml schema to suppress this warning.`,
      );
      return { field: 'id', kind: 'identifier' };
    }

    return { field: 'name', kind: 'identifier' };
  }

  if (IDENTIFIER_RE.test(value)) {
    return { field: value, kind: 'identifier' };
  }

  return { kind: 'template', template: value };
};

/**
 * Compose a JS template-string fragment that renders the aggregate's
 * display label using its `front.displayField`. Suitable for emission
 * inside a backtick-delimited string literal.
 *
 * @param schema   the aggregate's module definition schema
 * @param rowExpr  the row reference expression to substitute into
 *                 placeholders (e.g. `'row'`, `'this.userToDelete()'`,
 *                 `'permission'`)
 * @returns        a string suitable for emission inside a JS
 *                 template-string literal — the caller wraps it with
 *                 `\`...\`` or interpolates as needed
 *
 * Examples (with `rowExpr = 'row'`):
 *   - schema with no displayField → `'${row.name}'`
 *   - schema with displayField='email' → `'${row.email}'`
 *   - schema with displayField='{code} - {name}' → `'${row.code} - ${row.name}'`
 *   - schema with displayField='Plan: {planId}' → `'Plan: ${row.planId}'`
 *   - schema with displayField='{not.a.field}' → `'{not.a.field}'` (literal)
 *   - schema with displayField='{}' → `'{}'` (literal — empty braces)
 */
export const getDisplayFieldExpr = (
  schema: ModuleDefinitionSchema,
  rowExpr: string,
): string => {
  const ref = getDisplayField(schema);

  if (ref.kind === 'identifier') {
    return `\${${rowExpr}.${ref.field}}`;
  }

  return ref.template.replaceAll(
    PLACEHOLDER_GLOBAL_RE,
    (_match, identifier: string) => `\${${rowExpr}.${identifier}}`,
  );
};

/**
 * Compose the aggregate's `displayField` as a placeholder template suitable
 * for use as the second argument of the `ToOptionsPipe` runtime pipe in the
 * Aurora frontend lib.
 *
 * Always returns a `{<identifier>}` placeholder template, regardless of
 * whether the schema declares an identifier-shape or template-shape value:
 *   - **Identifier shape** (`'email'`) → returns `'{email}'`.
 *   - **Template shape** (`'{code} - {name}'`) → returns verbatim.
 *   - **Default (unset)** → returns `'{name}'`.
 *
 * Used by the search-select-family relationship partials to emit the pipe
 * argument inside the form-component template. Distinct from
 * `getDisplayFieldExpr`, which composes a `${rowExpr.x}` JS template-string
 * fragment for delete-toast / accessor-fn / accessor-key consumers (relation
 * columns emit `accessorFn`; scalar columns still use `accessorKey`).
 */
export const getDisplayFieldTemplate = (
  schema: ModuleDefinitionSchema,
): string => {
  const ref = getDisplayField(schema);

  if (ref.kind === 'identifier') {
    return `{${ref.field}}`;
  }

  return ref.template;
};

/**
 * Resolve a single property identifier from the aggregate's `displayField`,
 * regardless of whether the schema declares an identifier-shape or
 * template-shape value.
 *
 * Used by consumers that emit a single accessor key (e.g. the FK column
 * `accessorKey: '<rel>.<field>'`) and cannot consume a multi-field
 * template.
 *
 * Resolution rules:
 *   - **Identifier shape** → returns the identifier directly.
 *   - **Template shape** → returns the **first** identifier matched by
 *     the placeholder regex (left-to-right). If no valid placeholder
 *     exists in the template (e.g. `'literal text'`, `'{}'`,
 *     `'{not.a.field}'`), falls back to `'name'`.
 *   - **Default (unset)** → returns `'name'`.
 */
export const getDisplayFieldFirstIdentifier = (
  schema: ModuleDefinitionSchema,
): string => {
  const ref = getDisplayField(schema);

  if (ref.kind === 'identifier') {
    return ref.field;
  }

  const match = ref.template.match(PLACEHOLDER_FIRST_RE);
  return match ? match[1] : 'name';
};

const UNSAFE_ANGULAR_LITERAL_RE = /[{}@]/;

/**
 * Convert a `{<identifier>}`-placeholder template (the shape
 * `getDisplayFieldTemplate` / cross-schema `getTargetDisplayFieldTemplate`
 * return) into a static Angular interpolation string, substituting each
 * placeholder with `{{ <rowExpr>.<identifier> }}`. Literal text between
 * placeholders is emitted verbatim.
 *
 * Angular's template parser reads a bare `{`, `}`, or `@` as the start of an
 * interpolation or a control-flow block (`@if`/`@for`/...), so a literal
 * segment containing one of those three characters cannot be emitted safely
 * this way — this function throws, naming the offending template and
 * character, rather than emit a template Angular cannot parse.
 *
 * @param template  a `{<identifier>}`-placeholder template
 * @param rowExpr   the row reference substituted into each placeholder
 *                  (e.g. `'option'`)
 *
 * @example
 * templateToAngularInterpolation('{name}', 'option')
 * // '{{ option.name }}'
 * templateToAngularInterpolation('{code} - {name}', 'option')
 * // '{{ option.code }} - {{ option.name }}'
 */
export const templateToAngularInterpolation = (
  template: string,
  rowExpr: string,
): string => {
  let result = '';
  let cursor = 0;

  for (const match of template.matchAll(PLACEHOLDER_GLOBAL_RE)) {
    const literal = template.slice(cursor, match.index);
    assertAngularSafeLiteral(literal, template);
    result += literal + `{{ ${rowExpr}.${match[1]} }}`;
    cursor = match.index + match[0].length;
  }

  const trailing = template.slice(cursor);
  assertAngularSafeLiteral(trailing, template);
  return result + trailing;
};

function assertAngularSafeLiteral(literal: string, template: string): void {
  if (UNSAFE_ANGULAR_LITERAL_RE.test(literal)) {
    throw new Error(
      `front.displayField template '${template}' has a '{', '}', or '@' outside a {<field>} placeholder — Angular would parse it as an interpolation or a control-flow block. Remove it or rephrase the template.`,
    );
  }
}
