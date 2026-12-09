import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { parse } from 'yaml';

import { BLUEPRINT_FOLDER } from './config.js';
import {
  type PackageManifest,
  type PackageManifestSource,
  PACKAGE_MANIFESTS_FOLDER,
  parsePackageManifests,
} from './package-manifest.js';

/** Reads every `<package>.yaml` of a manifests directory (`blueprint/packages/`) and validates the set. */
export function loadPackageManifests(directory: string): PackageManifest[] {
  const files = readdirSync(directory)
    .filter((entry) => entry.endsWith('.yaml'))
    .sort();

  return parsePackageManifests(
    files.map((entry) => {
      const file = join(directory, entry);

      return { content: parse(readFileSync(file, 'utf8')) as unknown, file };
    }),
  );
}

/**
 * The manifest of each package tree of `templates/{backend,frontend}/packages/<package>/`, as the
 * validator's input: each tree carries its `package.yaml` at its root. The backend tree wins when
 * both halves carry one; a tree without a manifest (a package not yet in the catalog) is not a package.
 */
export function readTemplateManifestSources(templatesDir: string): PackageManifestSource[] {
  const found = new Map<string, string>();

  for (const half of ['frontend', 'backend']) {
    const packagesDir = join(templatesDir, half, 'packages');

    if (!existsSync(packagesDir)) continue;

    for (const entry of readdirSync(packagesDir)) {
      const file = join(packagesDir, entry, 'package.yaml');

      if (existsSync(file)) found.set(entry, file);
    }
  }

  return [...found]
    .sort(([a], [b]) => a.localeCompare(b))
    // The validator pairs a manifest's name with its file stem; here the stem is the package folder
    .map(([entry, file]) => ({
      content: parse(readFileSync(file, 'utf8')) as unknown,
      file: join(dirname(dirname(file)), `${entry}.yaml`),
    }));
}

/** Reads the manifests the published CLI ships, validated as one set. */
export function loadTemplatePackageManifests(templatesDir: string): PackageManifest[] {
  return parsePackageManifests(readTemplateManifestSources(templatesDir));
}

/** A package of the set a render is about to hold, with the template root its files are read from. */
export interface PackageSetEntry {
  manifest: PackageManifest;
  templatesDir: string;
}

/**
 * The manifests of the CLI's own templates plus those of the fetched trees (one root per fetched
 * package), validated as ONE set: `requires` of a fetched package resolves against the framework
 * packages, and a name present in two roots is refused, since the CLI and a repository would
 * disagree on what that package is.
 */
export function loadPackageSet(templatesDir: string, fetchedRoots: readonly string[]): PackageSetEntry[] {
  const roots = [templatesDir, ...fetchedRoots];
  const sources = roots.flatMap((root) =>
    readTemplateManifestSources(root).map((source) => ({ root, source })),
  );
  const manifests = parsePackageManifests(sources.map(({ source }) => source));

  const rootByName = new Map<string, string>();

  for (const [index, manifest] of manifests.entries()) {
    const previous = rootByName.get(manifest.name);

    if (previous !== undefined) {
      throw new Error(
        `Package "${manifest.name}" is carried by two template roots (${previous} and ${sources[index].root}): a name belongs to one source.`,
      );
    }

    rootByName.set(manifest.name, sources[index].root);
  }

  return manifests.map((manifest) => ({ manifest, templatesDir: rootByName.get(manifest.name) as string }));
}

/**
 * The manifests ownership is read from: the CLI's own plus those a render wrote to the project's
 * `blueprint/packages/` (or, in the monorepo, the source manifests kept there), validated as ONE set.
 * A CLI manifest wins on a name clash. No network: a fetched package reaches the project as a file.
 */
export function loadOwnershipManifests(templatesDir: string, projectDir: string): PackageManifest[] {
  const cliSources = readTemplateManifestSources(templatesDir);
  const cliNames = new Set(cliSources.map((source) => fileStem(source.file)));
  const directory = join(projectDir, BLUEPRINT_FOLDER, PACKAGE_MANIFESTS_FOLDER);
  const projectSources = existsSync(directory)
    ? readdirSync(directory)
        .filter((entry) => entry.endsWith('.yaml'))
        .sort()
        .map((entry) => ({
          content: parse(readFileSync(join(directory, entry), 'utf8')) as unknown,
          file: join(BLUEPRINT_FOLDER, PACKAGE_MANIFESTS_FOLDER, entry),
        }))
        .filter((source) => !cliNames.has(fileStem(source.file)))
    : [];

  return parsePackageManifests([...cliSources, ...projectSources]);
}

function fileStem(file: string): string {
  return basename(file, '.yaml');
}
