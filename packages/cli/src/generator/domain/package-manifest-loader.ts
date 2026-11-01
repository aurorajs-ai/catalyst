import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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
