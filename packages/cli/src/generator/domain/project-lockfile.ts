/**
 * Contract of `aurora.lock.yaml`: the project lockfile the CLI writes at the project root. It records
 * the installed packages, the CLI version that rendered the tip of `aurora/scaffold` and, optionally,
 * the pipeline set (`<ci-platform>/<hosting-platform>`) the project installed and the identity of its
 * mobile application; there is no per-package version because CLI, core and packages share one
 * version. Pure and deterministic: no I/O.
 */

import { parse, stringify } from 'yaml';

export const PROJECT_LOCKFILE_FILE = 'aurora.lock.yaml';

/** Refusal of every command that needs the installed package set; adoption is a manual, documented step. */
export const PROJECT_LOCKFILE_NOT_FOUND = `${PROJECT_LOCKFILE_FILE} not found at the project root: without it the installed packages are unknown, so nothing was changed. Adopt the project first: see "Adopt an installed project" in the catalyst-cli README.`;

/**
 * A locked package. Without `source` the CLI ships it (written as a bare name); with `source` it is
 * fetched from that git URL at the tag equal to `cliVersion` (written as a `{ name, source }` mapping).
 */
export interface LockedPackage {
  name: string;
  source?: string;
}

/**
 * The mobile application of a project. Both values are stored because neither can be derived again:
 * the identifier is permanent once the application is published, and a renamed folder must not
 * rename the application.
 */
export interface MobileApplication {
  /** The Android application id and iOS bundle identifier. */
  id: string;
  /** The name the device shows. */
  name: string;
}

/** What a project chose beyond its packages. Every render carries all of it, so none can be forgotten. */
export interface LockfileChoices {
  /** Absent means the project has no mobile application. */
  mobile?: MobileApplication;
  /** `<ci-platform>/<hosting-platform>`; absent means the project has no pipeline set. */
  pipeline?: string;
}

export interface ProjectLockfile extends LockfileChoices {
  cliVersion: string;
  packages: LockedPackage[];
}

/** The choices a lockfile declares, to hand to a render as one value. */
export function lockfileChoices(lockfile: ProjectLockfile): LockfileChoices {
  return {
    ...(lockfile.mobile === undefined ? {} : { mobile: lockfile.mobile }),
    ...(lockfile.pipeline === undefined ? {} : { pipeline: lockfile.pipeline }),
  };
}

const MOBILE_ID_FORM = /^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z][A-Za-z0-9]*)+$/;
const CONTROL_CHARACTER = /\p{Cc}/u;

/**
 * The one validation of a mobile application, shared by `catalyst new` and the lockfile parser. The
 * identifier is the form valid on Android and on iOS; the name is text a device can show.
 */
export function parseMobileApplication(raw: unknown): MobileApplication {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('"mobile" must be a mapping with "id" and "name"');
  }

  const { id, name, ...unknown } = raw as Record<string, unknown>;
  const unknownFields = Object.keys(unknown);

  if (unknownFields.length > 0) {
    throw new Error(`unknown field "${unknownFields[0]}" in "mobile"`);
  }

  if (typeof id !== 'string' || !MOBILE_ID_FORM.test(id)) {
    throw new Error(
      '"mobile" id must be two or more dot-separated segments, each starting with a letter and holding only letters and digits, for example com.avvale.orion',
    );
  }

  if (typeof name !== 'string' || name.trim() === '' || CONTROL_CHARACTER.test(name)) {
    throw new Error('"mobile" name must be non-empty single-line text without control characters');
  }

  return { id, name };
}

/** The names of the locked packages, source entries included. */
export function lockedPackageNames(lockfile: ProjectLockfile): string[] {
  return lockfile.packages.map((entry) => entry.name);
}

/** Same package set, same bytes: entries are deduplicated by name, sorted by name, each in its own form. */
export function serializeProjectLockfile(lockfile: ProjectLockfile): string {
  const byName = new Map<string, LockedPackage>();

  for (const entry of lockfile.packages) {
    if (!byName.has(entry.name)) byName.set(entry.name, entry);
  }

  const packages = [...byName.values()]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((entry) => (entry.source === undefined ? entry.name : { name: entry.name, source: entry.source }));

  return stringify(
    {
      cliVersion: lockfile.cliVersion,
      packages,
      ...(lockfile.pipeline === undefined ? {} : { pipeline: lockfile.pipeline }),
      ...(lockfile.mobile === undefined ? {} : { mobile: { id: lockfile.mobile.id, name: lockfile.mobile.name } }),
    },
    { defaultStringType: 'PLAIN' },
  );
}

export function parseProjectLockfile(content: string): ProjectLockfile {
  const raw = parse(content, { schema: 'core' }) as unknown;

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('the lockfile must be a mapping');
  }

  const { cliVersion, mobile, packages, pipeline, ...unknown } = raw as Record<string, unknown>;
  const unknownFields = Object.keys(unknown);

  if (unknownFields.length > 0) {
    throw new Error(`unknown field "${unknownFields[0]}"`);
  }

  if (typeof cliVersion !== 'string' || cliVersion === '') {
    throw new Error('"cliVersion" must be a non-empty string');
  }

  if (!Array.isArray(packages)) {
    throw new TypeError('"packages" must be a list of package names or { name, source } mappings');
  }

  const parsed: ProjectLockfile = { cliVersion, packages: packages.map((entry) => parseLockedPackage(entry)) };

  if (pipeline !== undefined) {
    if (typeof pipeline !== 'string' || !/^[^/]+\/[^/]+$/.test(pipeline)) {
      throw new Error('"pipeline" must be "<ci-platform>/<hosting-platform>", for example github/coolify');
    }

    parsed.pipeline = pipeline;
  }

  if (mobile !== undefined) {
    parsed.mobile = parseMobileApplication(mobile);
  }

  return parsed;
}

function parseLockedPackage(entry: unknown): LockedPackage {
  if (typeof entry === 'string') return { name: entry };

  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    throw new Error('"packages" must be a list of package names or { name, source } mappings');
  }

  const { name, source, ...unknown } = entry as Record<string, unknown>;
  const unknownFields = Object.keys(unknown);

  if (unknownFields.length > 0) {
    throw new Error(`unknown field "${unknownFields[0]}" in a "packages" entry`);
  }

  if (typeof name !== 'string' || name === '') {
    throw new Error('a "packages" mapping needs a non-empty "name"');
  }

  if (typeof source !== 'string' || source === '') {
    throw new Error(`"source" of package "${name}" must be a non-empty git URL`);
  }

  return { name, source };
}
