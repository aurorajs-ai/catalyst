/**
 * Defect E (harden-generator-emission-contract, design.md D11): a module can
 * exclude its own GraphQL SDL via `excludedFiles` and hand-declare the types
 * it would otherwise emit (`o-auth/credential` is the live example — it
 * excludes `o-auth-credential.graphql` and hand-declares
 * `OAuthCreateCredentialInput` there). Other emitted files (services,
 * handlers) still import that type from `@api/graphql`, and the generator
 * has no way to know whether the hand-maintained replacement declares it.
 *
 * Aborting would refuse to generate a module that is correct; skipping the
 * import would move the failure further from the cause. The generator does
 * neither: it emits as today and reports the obligation, naming the module,
 * the excluded artifact, the importing file and the imported type, so the
 * consumer can honour or challenge it.
 */

import path from 'node:path';

import { isFilePathAllowed } from '../utils/path-allowed.js';
import { toKebabCase, toPascalCase } from '../utils/string-utils.js';

export interface DeclaredSurfaceObligation {
  boundedContextName: string;
  excludedArtifact: string;
  importedType: string;
  importingFile: string;
  moduleName: string;
}

// Matches a rendered `import { A, B } from '@api/graphql';` regardless of
// whether importManager laid it out on one line or one-item-per-line.
const API_GRAPHQL_IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"]@api\/graphql['"];?/g;

/** The one file that declares every `@api/graphql` type of this module. */
function getModuleGraphqlPath(
  boundedContextName: string,
  moduleName: string,
): string {
  const bc = toKebabCase(boundedContextName);
  const mod = toKebabCase(moduleName);
  return path.posix.join(
    'src',
    '@api',
    bc,
    mod,
    'graphql',
    `${bc}-${mod}.graphql`,
  );
}

function extractGraphqlImportNames(contents: string): string[] {
  const names: string[] = [];
  for (const match of contents.matchAll(API_GRAPHQL_IMPORT)) {
    for (const item of match[1].split(',')) {
      const trimmed = item.trim();
      if (trimmed) names.push(trimmed);
    }
  }

  return names;
}

/**
 * A `@api/graphql` type belongs to this module's own SDL when it matches one
 * of the exact shapes the SDL template emits for it (see the file header for
 * the six declaration lines): the aggregate type `<Bc><Mod>`, its
 * `<Bc><Mod>CustomFieldValue` satellite, one `<Bc><Mod><PascalProp>Enum` per
 * enum property the aggregate declares, and the three verb-infix input shapes
 * (`<Bc>Create<Mod>Input`, `<Bc>Update<Mod>ByIdInput`,
 * `<Bc>Update<Mods>Input`).
 *
 * Judgment Day round 1 (confirmed warning): an earlier version matched with
 * `.startsWith(bcPascal) && .includes(modPascal)`, which is a loose
 * "appears anywhere" check — `OAuthApplicationClient` (the o-auth
 * `application-client` PIVOT's own aggregate type) then matched module
 * 'client' (and, unreported until measured, also 'application') purely
 * because that substring occurs later in the composite name.
 *
 * Round 2 (finding 9): the enum branch was the one shape still matching
 * loosely (`startsWith(bcMod) && endsWith('Enum')`), so the SAME composite
 * false positive survived there — `OAuthApplicationClientGrantTypeEnum`
 * matched module 'application'. The caller now supplies the aggregate's own
 * enum property names (`getEnumProperties`, the SAME filter the SDL template
 * iterates), so this branch is as exact as the other five.
 */
function belongsToModule(params: {
  boundedContextName: string;
  enumPropertyNames: string[];
  importedType: string;
  moduleName: string;
  moduleNames: string;
}): boolean {
  const bcPascal = toPascalCase(params.boundedContextName);
  const modPascal = toPascalCase(params.moduleName);
  const modsPascal = toPascalCase(params.moduleNames);
  const bcMod = `${bcPascal}${modPascal}`;

  const ownEnumTypes = new Set(
    params.enumPropertyNames.map(
      (propertyName) => `${bcMod}${toPascalCase(propertyName)}Enum`,
    ),
  );

  const { importedType } = params;

  return (
    importedType === bcMod ||
    importedType === `${bcMod}CustomFieldValue` ||
    ownEnumTypes.has(importedType) ||
    importedType === `${bcPascal}Create${modPascal}Input` ||
    importedType === `${bcPascal}Update${modPascal}ByIdInput` ||
    importedType === `${bcPascal}Update${modsPascal}Input`
  );
}

/**
 * Scans an already-rendered file for `@api/graphql` imports of types this
 * module's own SDL declares, and reports one obligation per type WHEN that
 * SDL is excluded via `excludedFiles` for this run. Reuses the same
 * exclusion check the file-emission path already runs
 * (`isFilePathAllowed`) — never reimplement the matching rules.
 */
export function findDeclaredSurfaceObligations(params: {
  boundedContextName: string;
  contents: string;
  /**
   * Names of the aggregate's OWN enum properties, as `getEnumProperties`
   * returns them — the exact list the SDL template iterates to emit one
   * `<Bc><Mod><PascalProp>Enum` declaration each. Required, not optional: a
   * caller that forgot it would silently fall back to a looser rule, which is
   * the bug round 2 closed.
   */
  enumPropertyNames: string[];
  excludedFiles: string[];
  importingFile: string;
  moduleName: string;
  moduleNames: string;
}): DeclaredSurfaceObligation[] {
  const {
    boundedContextName,
    contents,
    enumPropertyNames,
    excludedFiles,
    importingFile,
    moduleName,
    moduleNames,
  } = params;

  if (!boundedContextName || !moduleName) return [];

  const excludedArtifact = getModuleGraphqlPath(boundedContextName, moduleName);

  const sdlIsExcluded = !isFilePathAllowed(
    excludedArtifact,
    excludedFiles,
    [],
    boundedContextName,
    moduleName,
    moduleNames,
  );

  if (!sdlIsExcluded) return [];

  return extractGraphqlImportNames(contents)
    .filter((importedType) =>
      belongsToModule({
        boundedContextName,
        enumPropertyNames,
        importedType,
        moduleName,
        moduleNames,
      }),
    )
    .map((importedType) => ({
      boundedContextName,
      excludedArtifact,
      importedType,
      importingFile,
      moduleName,
    }));
}
