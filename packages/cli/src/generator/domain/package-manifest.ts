/**
 * Contract of `cliter/packages/<package>.yaml`: the hand-written manifest of an installable package.
 * Pure and deterministic: the validator receives already-parsed content and does no I/O. The manifest
 * declares data only; there is no field for hooks, scripts or code, and an unknown field is an error.
 */

/** Folder of `cliter/` that holds the manifests; it is not a bounded context. */
export const PACKAGE_MANIFESTS_FOLDER = 'packages';

export interface PackageManifestHalf {
  /** npm dependencies the half adds, each pinned to an exact version. */
  dependencies: Record<string, string>;
  /** Copy paths relative to the half's workspace (`backend/` or `frontend/`); empty means not installed. */
  paths: string[];
}

export interface PackageManifest {
  backend: PackageManifestHalf;
  /** `.env` keys and default values the package needs, applied after the merge. */
  env: Record<string, string>;
  frontend: PackageManifestHalf;
  label: string;
  name: string;
  /** Names of the packages that must be installed with this one; never version ranges. */
  requires: string[];
}

export interface PackageManifestSource {
  /** Parsed YAML, untrusted until validated. */
  content: unknown;
  /** Manifest location, used only to name it in errors. */
  file: string;
}

export class PackageManifestError extends Error {
  constructor(readonly problems: string[]) {
    super(
      `Invalid package manifest(s):\n${problems.map((problem) => `  - ${problem}`).join('\n')}`,
    );
    this.name = 'PackageManifestError';
  }
}

const MANIFEST_FIELDS = new Set([
  'backend',
  'env',
  'frontend',
  'label',
  'name',
  'requires',
]);
const HALF_FIELDS = new Set(['dependencies', 'paths']);
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[\dA-Za-z.-]+)?(?:\+[\dA-Za-z.-]+)?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function fileStem(file: string): string {
  const base = file.slice(file.lastIndexOf('/') + 1);

  return base.replace(/\.ya?ml$/, '');
}

function readHalf(
  half: unknown,
  halfName: 'backend' | 'frontend',
  at: (field: string) => string,
  problems: string[],
): PackageManifestHalf {
  const result: PackageManifestHalf = { dependencies: {}, paths: [] };

  if (half === undefined) return result;

  if (!isRecord(half)) {
    problems.push(`${at(halfName)}: must be a mapping`);

    return result;
  }

  for (const key of Object.keys(half)) {
    if (!HALF_FIELDS.has(key))
      problems.push(`${at(`${halfName}.${key}`)}: unknown field`);
  }

  const { dependencies, paths } = half;

  if (paths !== undefined) {
    if (
      Array.isArray(paths) &&
      paths.every((entry) => isNonEmptyString(entry))
    ) {
      result.paths = paths as string[];
    } else {
      problems.push(
        `${at(`${halfName}.paths`)}: must be a list of non-empty strings`,
      );
    }
  }

  if (dependencies !== undefined) {
    if (isRecord(dependencies)) {
      for (const [dependency, version] of Object.entries(dependencies)) {
        if (typeof version === 'string' && EXACT_VERSION.test(version)) {
          result.dependencies[dependency] = version;
        } else {
          problems.push(
            `${at(`${halfName}.dependencies.${dependency}`)}: "${String(version)}" is not an exact version (expected x.y.z)`,
          );
        }
      }
    } else {
      problems.push(
        `${at(`${halfName}.dependencies`)}: must be a mapping of package to exact version`,
      );
    }
  }

  return result;
}

function readManifest(
  source: PackageManifestSource,
  problems: string[],
): PackageManifest | undefined {
  const at = (field: string): string => `${source.file} ${field}`;

  if (!isRecord(source.content)) {
    problems.push(`${source.file}: must be a mapping`);

    return undefined;
  }

  const { content } = source;

  for (const key of Object.keys(content)) {
    if (!MANIFEST_FIELDS.has(key))
      problems.push(`${at(key)}: unknown field`);
  }

  const { label, name } = content;

  if (!isNonEmptyString(name)) {
    problems.push(`${at('name')}: required, a non-empty string`);
  } else if (name !== fileStem(source.file)) {
    problems.push(
      `${at('name')}: "${name}" must equal the file name "${fileStem(source.file)}"`,
    );
  }

  if (!isNonEmptyString(label))
    problems.push(`${at('label')}: required, a non-empty string`);

  let requires: string[] = [];

  if (content.requires !== undefined) {
    if (
      Array.isArray(content.requires) &&
      content.requires.every((entry) => isNonEmptyString(entry))
    ) {
      requires = content.requires as string[];
    } else {
      problems.push(`${at('requires')}: must be a list of package names`);
    }
  }

  const env: Record<string, string> = {};

  if (content.env !== undefined) {
    if (isRecord(content.env)) {
      for (const [key, value] of Object.entries(content.env)) {
        if (typeof value === 'string') {
          env[key] = value;
        } else {
          problems.push(`${at(`env.${key}`)}: must be a string`);
        }
      }
    } else {
      problems.push(`${at('env')}: must be a mapping of key to default value`);
    }
  }

  return {
    backend: readHalf(content.backend, 'backend', at, problems),
    env,
    frontend: readHalf(content.frontend, 'frontend', at, problems),
    label: typeof label === 'string' ? label : '',
    name: typeof name === 'string' ? name : '',
    requires,
  };
}

function findRequiresCycle(manifests: PackageManifest[]): string[] | undefined {
  const byName = new Map(
    manifests.map((manifest) => [manifest.name, manifest]),
  );
  const done = new Set<string>();

  function visit(name: string, trail: string[]): string[] | undefined {
    const start = trail.indexOf(name);

    if (start !== -1) return [...trail.slice(start), name];

    if (done.has(name)) return undefined;

    const next = [...trail, name];

    for (const required of byName.get(name)?.requires ?? []) {
      if (!byName.has(required)) continue;

      const cycle = visit(required, next);

      if (cycle) return cycle;
    }

    done.add(name);

    return undefined;
  }

  for (const manifest of manifests) {
    const cycle = visit(manifest.name, []);

    if (cycle) return cycle;
  }

  return undefined;
}

/**
 * Validates the whole set (the unit `requires` is resolved against) and returns the typed manifests
 * in input order. Every problem of every manifest is reported in one `PackageManifestError`.
 */
export function parsePackageManifests(
  sources: PackageManifestSource[],
): PackageManifest[] {
  const problems: string[] = [];
  const manifests: PackageManifest[] = [];
  const fileByName = new Map<string, string>();

  for (const source of sources) {
    const manifest = readManifest(source, problems);

    if (manifest) {
      manifests.push(manifest);
      fileByName.set(manifest.name, source.file);
    }
  }

  const known = new Set(manifests.map((manifest) => manifest.name));

  for (const manifest of manifests) {
    for (const required of manifest.requires) {
      if (!known.has(required)) {
        problems.push(
          `${fileByName.get(manifest.name)} requires: unknown package "${required}"`,
        );
      }
    }
  }

  const cycle = findRequiresCycle(manifests);

  if (cycle) problems.push(`requires cycle: ${cycle.join(' -> ')}`);

  if (problems.length > 0) throw new PackageManifestError(problems);

  return manifests;
}
