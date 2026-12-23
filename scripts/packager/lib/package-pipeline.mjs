import fse from 'fs-extra';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

import { writeAgentsSidecar } from './agents-sidecar.mjs';
import { listBoundedContexts } from './bc-pruning.mjs';
import { writeBusinessRulesSidecar } from './business-rules-sidecar.mjs';
import { cleanPublish } from './clean-publish.mjs';
import { copyToCLI } from './copy-to-cli.mjs';
import { writeManualSidecar } from './manual-sidecar.mjs';
import { writeModuleDefinitionsSidecar } from './module-definitions-sidecar.mjs';
import { writeNavigationI18nFragment } from './navigation-i18n.mjs';

// The one validator of the manifest contract lives in the CLI; the packager imports it instead of
// restating its rules. `tsImport` runs the TypeScript source from plain `node`, no flags needed.
const LOADER = path.resolve(
  import.meta.dirname,
  '../../../packages/cli/src/generator/domain/package-manifest-loader.ts',
);

// Backend (`@api`, `@app`, `@bridges`) and frontend (`i18n`, `apps`) subtrees keyed by bounded
// context. `@config`, `assets`, migrations and procedures are shared zones and never match.
const BC_SUBTREE =
  /^(?:src\/@api|src\/@app|src\/@bridges|public\/i18n|src\/app\/domains\/admin\/apps)\/([^/]+)/;
const MANIFEST_MODULE = path.resolve(
  import.meta.dirname,
  '../../../packages/cli/src/generator/domain/package-manifest.ts',
);
const { ownedBoundedContexts } = await tsImport(pathToFileURL(MANIFEST_MODULE).href, import.meta.url);
const FRONTEND_APPS = 'src/app/domains/admin/apps/';

/** Reads and validates every manifest of `blueprint/packages/` (the set `requires` resolves against). */
export async function loadManifests(directory) {
  const { loadPackageManifests } = await tsImport(pathToFileURL(LOADER).href, import.meta.url);
  return loadPackageManifests(directory);
}

/** Bounded contexts declared (`@api/<bc>`, `@app/<bc>`) by more than one manifest of the set. */
export function findBoundedContextCollisions(manifests) {
  const owners = new Map();
  for (const manifest of manifests) {
    for (const boundedContext of ownedBoundedContexts(manifest)) {
      owners.set(boundedContext, [...(owners.get(boundedContext) ?? []), manifest.name]);
    }
  }
  return [...owners]
    .filter(([, names]) => names.length > 1)
    .map(([boundedContext, names]) => ({ boundedContext, manifests: names }))
    .sort((a, b) => a.boundedContext.localeCompare(b.boundedContext));
}

/**
 * The declared paths that sit inside the subtree of a bounded context the package does not own.
 * `boundedContexts` is the list of directories of `backend/src/@app/`.
 */
export function findForeignBoundedContextPaths({ boundedContexts, manifest }) {
  const owned = ownedBoundedContexts(manifest);
  const known = new Set(boundedContexts);
  const foreign = [];
  for (const half of ['backend', 'frontend']) {
    for (const declared of manifest[half].paths) {
      const bc = BC_SUBTREE.exec(declared)?.[1];
      if (bc && known.has(bc) && !owned.has(bc)) foreign.push({ boundedContext: bc, path: declared });
    }
  }
  return foreign;
}

/**
 * Publish one package from its manifest into `<templatesRoot>/{backend,frontend}/packages/<name>`:
 * the declared paths (every one must exist), the manifest, and the sidecars (business rules, manual,
 * module definitions) of the package's own bounded contexts. Ownership is validated before anything is written. `root` is the source
 * monorepo; every other location derives from it so a test can point it at a fixture tree.
 *
 * A `framework-solution` never goes to `templatesRoot` (the public CLI mirror): it is written, with
 * the same layout, into the `solutionRoot` the caller passes, and refused without one.
 */
export async function publishPackage({
  name,
  root = '.',
  manifestsDir = `${root}/blueprint/packages`,
  appDir = `${root}/backend/src/@app`,
  templatesRoot = `${root}/packages/cli/src/templates`,
  solutionRoot,
  publishDir = `${root}/publish`,
}) {
  const manifests = await loadManifests(manifestsDir);
  const collisions = findBoundedContextCollisions(manifests);
  if (collisions.length > 0) {
    throw new Error(
      `A bounded context must be owned by one manifest in ${manifestsDir}:\n` +
        collisions
          .map(({ boundedContext, manifests: names }) => `  - ${boundedContext}: ${names.map((owner) => `${owner}.yaml`).join(', ')}`)
          .join('\n'),
    );
  }
  const manifest = manifests.find((candidate) => candidate.name === name);
  if (!manifest) throw new Error(`No manifest named "${name}" in ${manifestsDir}`);

  const manifestFile = `${manifestsDir}/${name}.yaml`;
  if (manifest.kind === 'framework-solution' && !solutionRoot) {
    throw new Error(
      `${manifestFile} is a framework-solution: it is never published into the CLI templates. Pass an explicit solutionRoot.`,
    );
  }
  // Same layout either way; only the destination tree depends on the kind.
  const outRoot = manifest.kind === 'framework-solution' ? solutionRoot : templatesRoot;
  const foreign = findForeignBoundedContextPaths({
    boundedContexts: listBoundedContexts(appDir),
    manifest,
  });
  if (foreign.length > 0) {
    throw new Error(
      `${manifestFile} declares paths inside bounded contexts it does not own:\n` +
        foreign.map(({ boundedContext, path: declared }) => `  - ${declared} (${boundedContext})`).join('\n'),
    );
  }

  for (const half of ['backend', 'frontend']) {
    const dest = `${outRoot}/${half}/packages/${name}`;
    if (manifest[half].paths.length === 0) {
      fs.rmSync(dest, { recursive: true, force: true });
      continue;
    }
    fs.rmSync(publishDir, { recursive: true, force: true });
    for (const declared of manifest[half].paths) {
      await fse.copy(`${root}/${half}/${declared}`, `${publishDir}/${declared}`);
    }
    await fse.copy(manifestFile, `${publishDir}/package.yaml`);
    await copyToCLI(publishDir, dest);
    cleanPublish(publishDir);
  }

  if (manifest.backend.paths.length > 0) {
    for (const boundedContext of [...ownedBoundedContexts(manifest)].sort()) {
      writeAgentsSidecar({
        boundedContext,
        outRoot: `${outRoot}/backend/agents`,
        sourceRoot: `${root}/blueprint`,
      });
      writeBusinessRulesSidecar({
        boundedContext,
        outRoot: `${outRoot}/backend/business-rules`,
        sourceRoot: `${root}/blueprint`,
      });
      writeManualSidecar({
        boundedContext,
        outRoot: `${outRoot}/backend/manual`,
        sourceRoot: `${root}/blueprint`,
      });
      writeModuleDefinitionsSidecar({
        boundedContext,
        outRoot: `${outRoot}/backend/module-definitions`,
        sourceRoot: `${root}/blueprint`,
      });
    }
  }

  const sourceDirs = manifest.frontend.paths
    .filter((declared) => declared.startsWith(FRONTEND_APPS))
    .map((declared) => `${root}/frontend/${declared}`);
  if (sourceDirs.length > 0) {
    await writeNavigationI18nFragment({
      dictionaryDir: `${root}/frontend/public/i18n/navigation`,
      outDir: `${outRoot}/frontend/navigation-i18n/${name}`,
      packageFolder: name,
      sourceDirs,
    });
  }
}
