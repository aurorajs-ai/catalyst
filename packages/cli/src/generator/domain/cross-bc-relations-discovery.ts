/**
 * Project-wide scan for every DECLARED cross-BC relation
 * (`generate-cross-bc-drizzle-relations`, design.md D3, tasks.md group 5) —
 * what the bidirectional trigger needs to answer "which candidates are
 * relevant to the module I am generating right now", whichever endpoint
 * that module is (source or target).
 *
 * Walks every `blueprint/<bc>/<module>.module.yaml`, INCLUDING every
 * many-to-many property's own pivot module (`buildPivotSchema(pivot)`) as a
 * separate candidate source — a pivot's own FK columns are independently
 * cross-BC-eligible (e.g. `hubAppAccount.account` -> `iam/account`), exactly
 * mirroring how `addPivotReferences` (`back.handler.ts`) registers the
 * pivot's own per-BC relations entry separately from its parent's.
 *
 * Discovery never decides resolution — that is `isModuleGenerated`'s job,
 * applied by the caller (`CodeWriter.resolveAndUpsertCrossBcRelations`).
 */

import fs from 'node:fs';
import path from 'node:path';

import type { CrossBcRelationCandidate } from './relations-builder.ts';

import { toKebabCase } from '../utils/string-utils.ts';
import { BLUEPRINT_FOLDER, SCHEMA_DEFINITION_EXTENSION } from './config.ts';
import { buildPivotSchema, type ModuleDefinitionSchema } from './model.ts';
import { PACKAGE_MANIFESTS_FOLDER } from './package-manifest.ts';
import { getManyToManyRelationshipProperties } from './property-filters.ts';
import { buildCrossBcRelationCandidates } from './relations-builder.ts';
import { loadSchema } from './schema-loader.ts';

/**
 * Candidates for one schema — empty for a module that opted out of the
 * Drizzle relations file entirely (`excludedFiles: ['src/@app/**']`), same
 * exclusion `addReferences`/`addPivotReferences` already check before
 * calling `declareBackSchemaInBcRelations`.
 */
function schemaCandidates(schema: ModuleDefinitionSchema): CrossBcRelationCandidate[] {
  if (schema.excludedFiles?.includes('src/@app/**')) return [];
  return buildCrossBcRelationCandidates(schema);
}

/**
 * Scans EVERY `blueprint/<bc>/<module>.module.yaml` under `cwd` and returns
 * every declared cross-BC relation candidate in the project.
 */
export function discoverDeclaredCrossBcRelations(cwd: string): CrossBcRelationCandidate[] {
  const blueprintDir = path.join(cwd, BLUEPRINT_FOLDER);
  if (!fs.existsSync(blueprintDir)) return [];

  const discovered: CrossBcRelationCandidate[] = [];

  for (const boundedContextName of fs.readdirSync(blueprintDir)) {
    if (boundedContextName === PACKAGE_MANIFESTS_FOLDER) continue;

    const bcDir = path.join(blueprintDir, boundedContextName);
    if (!fs.statSync(bcDir).isDirectory()) continue;

    for (const fileName of fs.readdirSync(bcDir)) {
      if (!fileName.endsWith(SCHEMA_DEFINITION_EXTENSION)) continue;
      const moduleName = fileName.slice(0, -SCHEMA_DEFINITION_EXTENSION.length);

      const schema = loadSchema(boundedContextName, moduleName, cwd);
      discovered.push(...schemaCandidates(schema));

      for (const property of getManyToManyRelationshipProperties(schema.aggregateProperties ?? [])) {
        if (!property.relationship?.pivot) continue;
        discovered.push(...schemaCandidates(buildPivotSchema(property.relationship.pivot)));
      }
    }
  }

  return discovered;
}

/**
 * Selects every cross-BC candidate relevant to the module CURRENTLY BEING
 * GENERATED (design.md D3, tasks.md group 5's bidirectional trigger) — its
 * OWN declared relations (computed fresh from `schema`, no disk dependency:
 * `generateBackModule`'s `saveSchema` step runs AFTER this point, so this
 * module's own YAML may not exist on disk yet) UNION every OTHER
 * already-declared relation elsewhere in the project whose TARGET is this
 * module. That reverse half is what completes a pair "generate A, then
 * generate B" without anyone returning to A: by the time B's own generation
 * reaches this call, A's relation to B is already on disk and B's own
 * module now exists too, so `resolveAndUpsertCrossBcRelations` (the caller)
 * finds it resolvable.
 */
export function selectRelevantCrossBcCandidates(
  schema: ModuleDefinitionSchema,
  cwd: string,
): CrossBcRelationCandidate[] {
  if (schema.excludedFiles?.includes('src/@app/**')) return [];

  const boundedContextKebab = toKebabCase(schema.boundedContextName);
  const moduleKebab = toKebabCase(schema.moduleName);
  const ownCandidates = buildCrossBcRelationCandidates(schema);

  const reverseCandidates = discoverDeclaredCrossBcRelations(cwd).filter(
    (candidate) =>
      candidate.targetBoundedContextKebab === boundedContextKebab &&
      candidate.targetModuleKebab === moduleKebab &&
      !(
        candidate.ownerBoundedContextKebab === boundedContextKebab &&
        candidate.ownerModuleKebab === moduleKebab
      ),
  );

  return [...ownCandidates, ...reverseCandidates];
}
