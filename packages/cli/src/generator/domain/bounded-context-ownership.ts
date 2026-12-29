/**
 * Who owns a bounded context, as `catalyst generate` needs to know before it registers anything
 * (standardize-bc-packaging-and-install, D17). A bounded context that a locked package ships is
 * PACKAGE-OWNED: its manifest declares its composition, so `generate` registers it nowhere. Any
 * other bounded context is PROJECT-OWNED and registers in `project.composition.ts`. Ownership is
 * read from `aurora.lock.yaml` and the manifests the CLI ships, never inferred from the folders.
 */

import { BLUEPRINT_FOLDER } from './config.ts';
import { loadOwnershipManifests } from './package-manifest-loader.ts';
import {
  ownedBoundedContexts,
  type PackageManifest,
  shippedFrontendBoundedContexts,
} from './package-manifest.ts';
import { readProjectLockfile } from './project-lockfile-io.ts';
import {
  PROJECT_LOCKFILE_FILE,
  lockedPackageNames,
  PROJECT_LOCKFILE_NOT_FOUND,
  type ProjectLockfile,
} from './project-lockfile.ts';

/** The locked package that owns each package-owned bounded context, keyed by its kebab-case name. */
export type PackageOwnedBoundedContexts = ReadonlyMap<string, PackageManifest>;

/**
 * Maps every bounded context a locked package ships (backend `@api`/`@app` roots or frontend
 * `apps/<bc>` roots) to that package. Refuses a lockfile that locks a package `catalog` lacks: its
 * bounded contexts would silently become project-owned.
 */
export function resolvePackageOwnedBoundedContexts(
  catalog: PackageManifest[],
  lockfile: ProjectLockfile,
): PackageOwnedBoundedContexts {
  const lockedNames = lockedPackageNames(lockfile);
  const unshipped = lockedNames.filter(
    (name) => !catalog.some((manifest) => manifest.name === name),
  );

  if (unshipped.length > 0) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} locks ${unshipped.map((name) => `"${name}"`).join(', ')}, which neither this catalyst-cli nor the project's ${BLUEPRINT_FOLDER}/packages/ carries a manifest for: the owner of each bounded context is unknown, so nothing was generated. See "A framework solution" in the catalyst-cli README for a framework solution, which is locked with its "source", or "Leave a package the CLI no longer ships" for a package the project takes over.`,
    );
  }

  const owners = new Map<string, PackageManifest>();

  for (const manifest of catalog) {
    if (!lockedNames.includes(manifest.name)) continue;

    const boundedContexts = new Set([
      ...ownedBoundedContexts(manifest),
      ...shippedFrontendBoundedContexts(manifest),
    ]);

    for (const boundedContext of boundedContexts) owners.set(boundedContext, manifest);
  }

  return owners;
}

/** Reads `aurora.lock.yaml` of `projectDir` and resolves ownership against the shipped manifests. */
export function loadPackageOwnedBoundedContexts(
  projectDir: string,
  templatesDir: string,
): PackageOwnedBoundedContexts {
  const lockfile = readProjectLockfile(projectDir);

  if (!lockfile) throw new Error(PROJECT_LOCKFILE_NOT_FOUND);

  return resolvePackageOwnedBoundedContexts(loadOwnershipManifests(templatesDir, projectDir), lockfile);
}
