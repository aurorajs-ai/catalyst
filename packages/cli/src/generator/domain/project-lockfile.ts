/**
 * Contract of `aurora.lock.yaml`: the project lockfile the CLI writes at the project root. It records
 * the installed package names and the CLI version that rendered the tip of `aurora/scaffold`; there
 * is no per-package version because CLI, core and packages share one version. Pure and
 * deterministic: no I/O.
 */

import { parse, stringify } from 'yaml';

export const PROJECT_LOCKFILE_FILE = 'aurora.lock.yaml';

/** Refusal of every command that needs the installed package set; adoption is a manual, documented step. */
export const PROJECT_LOCKFILE_NOT_FOUND = `${PROJECT_LOCKFILE_FILE} not found at the project root: without it the installed packages are unknown, so nothing was changed. Adopt the project first: see "Adopt an installed project" in the catalyst-cli README.`;

export interface ProjectLockfile {
  cliVersion: string;
  packages: string[];
}

/** Same package set, same bytes: names are deduplicated and sorted. */
export function serializeProjectLockfile(lockfile: ProjectLockfile): string {
  const packages = [...new Set(lockfile.packages)].sort();

  return stringify({ cliVersion: lockfile.cliVersion, packages }, { defaultStringType: 'PLAIN' });
}

export function parseProjectLockfile(content: string): ProjectLockfile {
  const raw = parse(content, { schema: 'core' }) as unknown;

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('the lockfile must be a mapping');
  }

  const { cliVersion, packages, ...unknown } = raw as Record<string, unknown>;
  const unknownFields = Object.keys(unknown);

  if (unknownFields.length > 0) {
    throw new Error(`unknown field "${unknownFields[0]}"`);
  }

  if (typeof cliVersion !== 'string' || cliVersion === '') {
    throw new Error('"cliVersion" must be a non-empty string');
  }

  if (!Array.isArray(packages) || !packages.every((name) => typeof name === 'string')) {
    throw new Error('"packages" must be a list of package names');
  }

  return { cliVersion, packages: packages as string[] };
}
