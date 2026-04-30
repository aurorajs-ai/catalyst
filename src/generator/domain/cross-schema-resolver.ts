/**
 * SPEC-15 cross-schema resolution helpers.
 * When the parent's codegen needs the FK property pointing back to it from a child module,
 * it loads the child schema on-demand. These helpers encapsulate the loading + lookup.
 */

import type { ModuleDefinitionSchema } from './model.js';

import { loadSchema } from './schema-loader.js';

/**
 * Resolves the FK property name on the child pointing back to the parent.
 * Used by `widget.type: grid-elements-manager` dispatch to compute `parentFilter` and `parentDefaults`.
 *
 * Walks `aggregateProperties` in YAML order; returns the first property whose
 * `relationship.type === 'many-to-one'` AND `relationship.modulePath === parentModulePath`.
 * Throws if no such property exists.
 *
 * @param parentModulePath path of the parent module, format `<bc>/<mod>`.
 * @param childModulePath  path of the child module, format `<bc>/<mod>`.
 * @param cwd              working directory (defaults to `process.cwd()`).
 */
export function resolveChildFkField(
  parentModulePath: string,
  childModulePath: string,
  cwd: string = process.cwd(),
): string {
  const [childBc, childMod] = childModulePath.split('/');
  if (!childBc || !childMod) {
    throw new Error(
      `[SPEC-15] resolveChildFkField: invalid childModulePath '${childModulePath}'. Expected format '<bc>/<mod>'.`,
    );
  }

  const childSchema = loadSchema(childBc, childMod, cwd);
  return findFkProperty(childSchema, parentModulePath);
}

/**
 * Pure lookup over an already-loaded child schema. Exposed separately for
 * tests and for callers that have the schema in hand.
 */
export function findFkProperty(
  childSchema: ModuleDefinitionSchema,
  parentModulePath: string,
): string {
  for (const prop of childSchema.aggregateProperties) {
    if (
      prop.relationship?.type === 'many-to-one' &&
      prop.relationship.modulePath === parentModulePath
    ) {
      return prop.name;
    }
  }

  throw new Error(
    `[SPEC-15] No many-to-one back-reference found in ${childSchema.boundedContextName}/${childSchema.moduleName} pointing to ${parentModulePath}. The child module must declare a property with relationship.type: many-to-one and relationship.modulePath: ${parentModulePath} for grid-elements-manager to work.`,
  );
}
