import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';

import {
  type PackageManifest,
  parsePackageManifests,
} from './package-manifest.js';

/** Reads every `<package>.yaml` of a manifests directory (`cliter/packages/`) and validates the set. */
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
 * Reads the manifests the published CLI ships: each package tree carries its `package.yaml` at the
 * root of `templates/{backend,frontend}/packages/<package>/`. The backend tree wins when both halves
 * carry one; a tree without a manifest (a package not yet in the catalog) is not a package.
 */
export function loadTemplatePackageManifests(templatesDir: string): PackageManifest[] {
  const found = new Map<string, string>();

  for (const half of ['frontend', 'backend']) {
    const packagesDir = join(templatesDir, half, 'packages');

    if (!existsSync(packagesDir)) continue;

    for (const entry of readdirSync(packagesDir)) {
      const file = join(packagesDir, entry, 'package.yaml');

      if (existsSync(file)) found.set(entry, file);
    }
  }

  return parsePackageManifests(
    [...found]
      .sort(([a], [b]) => a.localeCompare(b))
      // The validator pairs a manifest's name with its file stem; here the stem is the package folder
      .map(([entry, file]) => ({
        content: parse(readFileSync(file, 'utf8')) as unknown,
        file: join(dirname(dirname(file)), `${entry}.yaml`),
      })),
  );
}
