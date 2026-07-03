/**
 * Per-BC Drizzle relations assembly file — idempotent incremental update
 * (design.md D1, tasks.md §5.3/5.4).
 *
 * RQB v2's `defineRelations` must be called once per bounded context with
 * every module's `pgTable` in scope. `upsertBcRelationsFile` lets a single
 * module regeneration update only ITS block inside the file's three marked
 * regions — schema imports, schema map entries, relations map entries —
 * without touching any other module's block. This is a plain-text marker
 * transform (NOT ts-morph/AST): the AST anchor strategy (D3) is reserved for
 * the code-writer rewrite in group 8, out of scope for this change.
 */

import { toCamelCase } from './string-utils.js';

export interface BcRelationsModuleEntry {
  /** Import statement bringing the module's `pgTable` into scope. */
  importLine: string;
  /** Stable per-module marker key — typically the module's camelCase name. */
  moduleKey: string;
  /** Entry block inside the `defineRelations` callback's returned object. */
  relationsEntryBlock: string;
  /** Entry line inside the `<bc>Schema` map (`  <key>: <table>,`). */
  schemaEntryLine: string;
}

const REGION = {
  imports: 'SCHEMA-IMPORTS',
  relations: 'RELATIONS-ENTRIES',
  schema: 'SCHEMA-ENTRIES',
} as const;

/** Emits the initial, empty per-BC relations assembly skeleton. */
export function emptyBcRelationsSkeleton(boundedContextName: string): string {
  const bcCamel = toCamelCase(boundedContextName);

  return `/**
* @aurora-catalyst-generated
* @source cliter/${boundedContextName}
*/
import { defineRelations } from 'drizzle-orm';

// AURORA:${REGION.imports}-START
// AURORA:${REGION.imports}-END

export const ${bcCamel}Schema = {
  // AURORA:${REGION.schema}-START
  // AURORA:${REGION.schema}-END
};

export const ${bcCamel}Relations = defineRelations(${bcCamel}Schema, (r) => ({
  // AURORA:${REGION.relations}-START
  // AURORA:${REGION.relations}-END
}));
`;
}

/**
 * Replaces the per-module marked block (if present) or inserts a new one
 * right before the region's END marker (if absent). Both the region and the
 * module markers are matched literally — no AST parsing.
 */
function upsertModuleBlockInRegion(
  content: string,
  regionName: string,
  moduleKey: string,
  blockBody: string,
): string {
  // Marker id is scoped by region — the three regions share the same
  // moduleKey, so an unscoped marker would collide across regions (the
  // "does this module block already exist" check would match whichever
  // region's block happens to come first in the file).
  const moduleStart = `// AURORA:MODULE:${regionName}:${moduleKey}-START`;
  const moduleEnd = `// AURORA:MODULE:${regionName}:${moduleKey}-END`;
  const newBlock = `${moduleStart}\n${blockBody}\n${moduleEnd}`;

  const existingModuleBlockPattern = new RegExp(
    `${escapeRegExp(moduleStart)}[\\s\\S]*?${escapeRegExp(moduleEnd)}`,
  );

  if (existingModuleBlockPattern.test(content)) {
    return content.replace(existingModuleBlockPattern, newBlock);
  }

  const regionEndMarker = `// AURORA:${regionName}-END`;
  const regionEndIndex = content.indexOf(regionEndMarker);
  if (regionEndIndex === -1) {
    throw new Error(`Region end marker not found: ${regionEndMarker}`);
  }

  return (
    content.slice(0, regionEndIndex) +
    newBlock +
    '\n' +
    content.slice(regionEndIndex)
  );
}

function escapeRegExp(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

/**
 * Upserts one module's entry across the three marked regions of a per-BC
 * relations assembly file. Idempotent: applying the same entry twice yields
 * identical output. Applying a DIFFERENT entry for an already-registered
 * `moduleKey` replaces its block in place, leaving every other module's
 * block untouched.
 */
export function upsertBcRelationsFile(content: string, entry: BcRelationsModuleEntry): string {
  let next = content;
  next = upsertModuleBlockInRegion(next, REGION.imports, entry.moduleKey, entry.importLine);
  next = upsertModuleBlockInRegion(next, REGION.schema, entry.moduleKey, entry.schemaEntryLine);
  next = upsertModuleBlockInRegion(next, REGION.relations, entry.moduleKey, entry.relationsEntryBlock);
  return next;
}
