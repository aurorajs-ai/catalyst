/**
 * Resolution primitive for cross-bounded-context relations
 * (`generate-cross-bc-drizzle-relations`, design.md D3 "Resolution test",
 * tasks.md group 4).
 *
 * A YAML declaration under `blueprint/` is NOT evidence a relation's target
 * exists: 12 of the 30 declared cross-BC references measured in T-4.1 have
 * a YAML with no generated module at all. The only evidence that matters is
 * whether the target's backend module has actually been generated — its
 * `@app/<bc>/<module>/index.ts` barrel, the SAME barrel
 * `buildBcRelationsModuleEntry`'s `importPath` names and
 * `upsertBcRelationsFile`'s import anchor targets (HR-BARRELS-002). If that
 * barrel is not on disk, upserting a cross-BC entry that imports its table
 * symbol would produce a dangling import.
 */

import fs from 'node:fs';
import path from 'node:path';

import { toKebabCase } from '../utils/string-utils.js';

/** Whether `boundedContextName`/`moduleName` has a generated backend module under `srcDir`. */
export function isModuleGenerated(
  srcDir: string,
  boundedContextName: string,
  moduleName: string,
): boolean {
  const barrelPath = path.join(
    srcDir,
    '@app',
    toKebabCase(boundedContextName),
    toKebabCase(moduleName),
    'index.ts',
  );

  return fs.existsSync(barrelPath);
}
