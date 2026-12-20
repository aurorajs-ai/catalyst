/**
 * What `catalyst add <package>` is about to install: the requested package, its requirements
 * resolved transitively, and the packages the lockfile already holds left out. Pure: every failure
 * here happens before the CLI writes to git.
 */

import type { PackageManifest } from './package-manifest.ts';

export interface PackageInstallPlan {
  /** Packages this run adds, requirements first, the requested package last (absent when installed). */
  added: string[];
  /** The full package set after the run: the locked packages plus `added`, sorted. */
  packages: string[];
  requested: string;
  /** The packages `added` brings in because the requested one needs them. */
  requirements: string[];
}

function sortedNames(manifests: PackageManifest[]): string {
  return manifests
    .map((manifest) => manifest.name)
    .sort()
    .join(', ');
}

/** Fails naming the valid packages when `name` is not in the catalog. */
export function assertKnownPackage(catalog: PackageManifest[], name: string): void {
  if (!catalog.some((manifest) => manifest.name === name)) {
    throw new Error(`Unknown package "${name}". Valid packages: ${sortedNames(catalog)}.`);
  }
}

/**
 * Resolves `requested` against `catalog` and the `installed` names of the lockfile. Fails, naming
 * the packages involved, on an unknown package, a requirement missing from the catalog, a locked
 * package this CLI does not ship, and a `requires` cycle.
 */
export function resolveInstallPlan(
  catalog: PackageManifest[],
  installed: string[],
  requested: string,
): PackageInstallPlan {
  const byName = new Map(catalog.map((manifest) => [manifest.name, manifest]));

  assertKnownPackage(catalog, requested);

  for (const name of installed) {
    if (!byName.has(name)) {
      throw new Error(
        `The lockfile lists "${name}", which this CLI does not ship. Valid packages: ${sortedNames(catalog)}.`,
      );
    }
  }

  const locked = new Set(installed);
  const added: string[] = [];
  const done = new Set<string>();

  // Depth-first, so a requirement lands in `added` before the package that needs it
  const visit = (name: string, path: string[]): void => {
    if (path.includes(name)) {
      throw new Error(`requires cycle: ${[...path.slice(path.indexOf(name)), name].join(' -> ')}`);
    }

    if (done.has(name)) return;

    for (const required of byName.get(name)!.requires) {
      if (!byName.has(required)) {
        throw new Error(
          `Package "${name}" requires "${required}", which is not in the catalog. Valid packages: ${sortedNames(catalog)}.`,
        );
      }

      visit(required, [...path, name]);
    }

    done.add(name);

    if (!locked.has(name)) added.push(name);
  };

  visit(requested, []);

  return {
    added,
    packages: [...new Set([...added, ...installed])].sort(),
    requested,
    requirements: added.filter((name) => name !== requested),
  };
}

/** The plan `catalyst add` prints before it writes anything. */
export function formatInstallPlan(plan: PackageInstallPlan): string {
  if (plan.added.length === 0) {
    return `Nothing to add: "${plan.requested}" is already installed.`;
  }

  return [
    'Packages to add:',
    ...plan.added.map(
      (name) => `  + ${name} (${name === plan.requested ? 'requested' : 'required'})`,
    ),
  ].join('\n');
}
