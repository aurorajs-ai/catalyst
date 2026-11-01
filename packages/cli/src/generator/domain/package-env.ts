/**
 * What the package manifests' `env` maps ask of a project's `.env`: keys with a value are written
 * when absent, keys declared `null` are required with no valid default and are only reported when
 * missing. Pure: it reads the `.env` content it is given and writes nothing.
 */

import type { PackageManifest } from './package-manifest.js';

/** `.env` assignments as key to value, comments and spacing dropped. */
function parseEnv(content: string): Map<string, string> {
  const values = new Map<string, string>();

  for (const raw of content.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    const at = line.indexOf('=');

    if (at > 0) values.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }

  return values;
}

/** The keys with a value that the `.env` does not hold yet, first manifest wins. */
export function envValuesToWrite(
  manifests: PackageManifest[],
  envContent: string,
): Record<string, string> {
  const present = parseEnv(envContent);
  const toWrite: Record<string, string> = {};

  for (const manifest of manifests) {
    for (const [key, value] of Object.entries(manifest.env)) {
      if (value !== null && !present.has(key) && !(key in toWrite)) toWrite[key] = value;
    }
  }

  return toWrite;
}

/**
 * The required (`null`) keys the `.env` lacks or leaves empty, in manifest order and listed once.
 * A key another manifest gives a value is not required: the value is written instead.
 */
export function missingRequiredEnvKeys(
  manifests: PackageManifest[],
  envContent: string,
): string[] {
  const present = parseEnv(envContent);
  const valued = new Set(
    manifests.flatMap((manifest) =>
      Object.entries(manifest.env)
        .filter(([, value]) => value !== null)
        .map(([key]) => key),
    ),
  );
  const missing: string[] = [];

  for (const manifest of manifests) {
    for (const [key, value] of Object.entries(manifest.env)) {
      if (value === null && !valued.has(key) && !present.get(key) && !missing.includes(key)) {
        missing.push(key);
      }
    }
  }

  return missing;
}
