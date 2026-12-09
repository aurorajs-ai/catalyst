/**
 * Expands a `front.displayField` template — a bare field identifier
 * (`'name'`) or a `'{code} - {name}'` interpolation pattern — against a
 * record, substituting each `{<field>}` placeholder with the record's value
 * at that key; a one-hop `{<relation>.<field>}` placeholder reads the field of the
 * nested relation object. A bare identifier is treated equivalently to its
 * curly-wrapped form. A `null`/`undefined` field value expands to an empty
 * string (so does a null/missing relation); anything outside a placeholder (including a separator like `' - '`)
 * is emitted verbatim.
 *
 * Single source of truth for the `{field}` interpolation shared by
 * `ToOptionsPipe` (search-select family) and `itemLabelOf` (select /
 * multiple-select family) — both widget families render the identical label
 * for the identical `displayField`.
 *
 * @example
 * ```ts
 * expandDisplayFieldTemplate('name', { name: 'Foo' }); // 'Foo'
 * expandDisplayFieldTemplate('{code} - {name}', { code: 'AB', name: 'Foo' }); // 'AB - Foo'
 * ```
 */
export function expandDisplayFieldTemplate(
  template: string,
  item: Record<string, unknown>,
): string {
  const expr = /\{/.test(template) ? template : `{${template}}`;
  return expr.replace(/\{(\w+)(?:\.(\w+))?\}/g, (_, key: string, leaf?: string) => {
    const head = item[key];
    const value =
      leaf === undefined ? head : (head as Record<string, unknown> | null | undefined)?.[leaf];
    return value == null ? '' : String(value);
  });
}
