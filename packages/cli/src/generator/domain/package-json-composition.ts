/**
 * Pure renderer of a half's `package.json`: the scaffold's content plus the npm dependencies the
 * package manifests declare. JSON cannot import a developer-owned file, so developer additions on
 * the project's branch reach the file through git's merge, not through this renderer. Only
 * `dependencies` changes; every other field keeps its place and the file keeps its formatting
 * (two-space indentation, final newline), measured on the published scaffold.
 */

import type { PackageManifest } from './package-manifest.ts';

import { BLUEPRINT_FOLDER } from './config.ts';
import { PACKAGE_MANIFESTS_FOLDER } from './package-manifest.ts';

export class PackageJsonRenderError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(
      `Cannot render package.json:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`,
    );
    this.problems = problems;
    this.name = 'PackageJsonRenderError';
  }
}

interface DeclaredDependency {
  manifest: PackageManifest;
  version: string;
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;

  return a > b ? 1 : 0;
}

function manifestFile(manifest: PackageManifest): string {
  return `${BLUEPRINT_FOLDER}/${PACKAGE_MANIFESTS_FOLDER}/${manifest.name}.yaml`;
}

/** Dependencies by package name, in manifest-name order so the reported conflicts are stable. */
function declaredDependencies(
  manifests: PackageManifest[],
  half: 'backend' | 'frontend',
  shipped: Set<string>,
  problems: string[],
): Map<string, DeclaredDependency> {
  const declared = new Map<string, DeclaredDependency>();
  const ordered = [...manifests].sort((a, b) => compareOrdinal(a.name, b.name));

  for (const manifest of ordered) {
    for (const [name, version] of Object.entries(manifest[half].dependencies)) {
      if (shipped.has(name)) {
        problems.push(
          `${manifestFile(manifest)} ${half}.dependencies: "${name}" is already in the scaffold package.json`,
        );
        continue;
      }

      const first = declared.get(name);

      if (first && first.version !== version) {
        problems.push(
          `"${name}" is declared as ${first.version} by ${manifestFile(first.manifest)} and as ${version} by ${manifestFile(manifest)}`,
        );
      } else if (!first) {
        declared.set(name, { manifest, version });
      }
    }
  }

  return declared;
}

/**
 * The half's `package.json` for the package set: scaffold dependencies plus the manifests' own,
 * sorted by name. A dependency the scaffold ships, or one two manifests pin differently, fails the
 * render naming the manifests.
 */
export function renderPackageJson(
  scaffoldContent: string,
  manifests: PackageManifest[],
  half: 'backend' | 'frontend',
): string {
  const scaffold = JSON.parse(scaffoldContent) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const dependencies = scaffold.dependencies ?? {};
  const shipped = new Set([
    ...Object.keys(dependencies),
    ...Object.keys(scaffold.devDependencies ?? {}),
  ]);
  const problems: string[] = [];
  const declared = declaredDependencies(manifests, half, shipped, problems);

  if (problems.length > 0) throw new PackageJsonRenderError(problems);

  const merged = { ...dependencies };

  for (const [name, { version }] of declared) merged[name] = version;

  const sorted = Object.fromEntries(
    Object.entries(merged).sort(([a], [b]) => compareOrdinal(a, b)),
  );

  return `${JSON.stringify({ ...scaffold, dependencies: sorted }, null, 2)}\n`;
}
