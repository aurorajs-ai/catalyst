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
 * A `@api/graphql` type belongs to this module's own SDL when it carries the
 * bounded context's PascalCase prefix AND the module's PascalCase name
 * (singular or plural) — the exact naming convention the SDL template itself
 * follows (`<Bc>Create<Mod>Input`, `<Bc>Update<Mods>Input`, the aggregate
 * type `<Bc><Mod>` itself). This keeps the check from misfiring on another
 * module's type imported for a relation column.
 */
function belongsToModule(
  importedType: string,
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
): boolean {
  const bcPascal = toPascalCase(boundedContextName);
  const modPascal = toPascalCase(moduleName);
  const modsPascal = toPascalCase(moduleNames);

  return (
    importedType.startsWith(bcPascal) &&
    (importedType.includes(modPascal) || importedType.includes(modsPascal))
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
  excludedFiles: string[];
  importingFile: string;
  moduleName: string;
  moduleNames: string;
}): DeclaredSurfaceObligation[] {
  const {
    boundedContextName,
    contents,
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
      belongsToModule(importedType, boundedContextName, moduleName, moduleNames),
    )
    .map((importedType) => ({
      boundedContextName,
      excludedArtifact,
      importedType,
      importingFile,
      moduleName,
    }));
}
