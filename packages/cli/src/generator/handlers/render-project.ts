import * as fs from 'node:fs';
import { dirname, join } from 'node:path';

import { generateBackendComposition, orderPackageManifests } from '../domain/backend-composition.js';
import { generateFrontendComposition } from '../domain/frontend-composition.js';
import { renderPackageJson } from '../domain/package-json-composition.js';
import { ownedBoundedContexts, type PackageManifest } from '../domain/package-manifest.js';
import { writeProjectLockfile } from '../domain/project-lockfile-io.js';
import { copyDirRecursive, mergeNavigationI18n } from './handler-utils.js';
import { renderScaffold } from './monorepo.handler.js';

type Half = 'backend' | 'frontend';

function writeFile(file: string, content: string): void {
  fs.mkdirSync(dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

/** Copies the paths the manifest declares for `half` from the package tree into the rendering. */
function copyDeclaredPaths(templatesDir: string, dest: string, manifest: PackageManifest, half: Half): void {
  const tree = join(templatesDir, half, 'packages', manifest.name);

  for (const declared of manifest[half].paths) {
    const source = join(tree, declared);

    if (!fs.existsSync(source)) {
      throw new Error(`Package "${manifest.name}" declares ${half} path "${declared}", which its template tree does not carry.`);
    }

    const target = join(dest, half, declared);

    if (fs.statSync(source).isDirectory()) {
      copyDirRecursive(source, target);
    } else {
      fs.mkdirSync(dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
  }
}

interface Sidecar {
  /** Destination under `cliter/<bc>/`. */
  readonly destination: string;
  /** Folder under `templates/backend/`, one subfolder per bounded context. */
  readonly folder: string;
  /** Files at the sidecar's root that belong to `cliter/<bc>/` itself, not to `destination`. */
  readonly rootFiles: ReadonlySet<string>;
}

const SIDECARS: readonly Sidecar[] = [
  { destination: 'business-rules', folder: 'business-rules', rootFiles: new Set() },
  // The packager's `SIDECAR_ROOT_FILES` (`scripts/packager/lib/manual-sidecar.mjs`).
  { destination: 'manual', folder: 'manual', rootFiles: new Set(['actions.yaml', 'CONTEXT.md', 'processes.yaml']) },
];

/** The sidecars of the package's own bounded contexts, under `cliter/<bc>/`. */
function copySidecars(templatesDir: string, dest: string, manifest: PackageManifest): void {
  for (const boundedContext of ownedBoundedContexts(manifest)) {
    const boundedContextDir = join(dest, 'cliter', boundedContext);

    for (const { destination, folder, rootFiles } of SIDECARS) {
      const source = join(templatesDir, 'backend', folder, boundedContext);

      if (!fs.existsSync(source)) continue;

      for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
        const from = join(source, entry.name);
        const target = rootFiles.has(entry.name) ? boundedContextDir : join(boundedContextDir, destination);

        if (entry.isDirectory()) {
          copyDirRecursive(from, join(target, entry.name));
        } else {
          fs.mkdirSync(target, { recursive: true });
          fs.copyFileSync(from, join(target, entry.name));
        }
      }
    }
  }
}

/**
 * Renders the scaffold plus the package set `manifests` into `dest`: the scaffold copy, each
 * package's declared paths, the composition files and the `package.json` of both halves generated
 * from the whole set, the navigation i18n fragments, the sidecars and the lockfile listing the set.
 * A pure function of the templates, the set and the CLI version, so the same inputs render the same
 * bytes. Shared by `catalyst add` and, with the locked set, `catalyst upgrade`.
 */
export function renderProject(
  templatesDir: string,
  dest: string,
  cliVersion: string,
  manifests: PackageManifest[],
): void {
  const ordered = orderPackageManifests(manifests);

  renderScaffold(templatesDir, dest, cliVersion);

  for (const manifest of ordered) {
    copyDeclaredPaths(templatesDir, dest, manifest, 'backend');
    copyDeclaredPaths(templatesDir, dest, manifest, 'frontend');
    copySidecars(templatesDir, dest, manifest);
  }

  for (const [path, content] of Object.entries(generateBackendComposition(ordered))) {
    writeFile(join(dest, 'backend', path), content);
  }

  for (const [path, content] of Object.entries(generateFrontendComposition(ordered))) {
    writeFile(join(dest, 'frontend', path), content);
  }

  for (const half of ['backend', 'frontend'] as const) {
    const file = join(dest, half, 'package.json');

    writeFile(file, renderPackageJson(fs.readFileSync(file, 'utf8'), ordered, half));
  }

  for (const manifest of ordered) {
    mergeNavigationI18n(
      join(templatesDir, 'frontend', 'navigation-i18n', manifest.name),
      join(dest, 'frontend'),
    );
  }

  writeProjectLockfile(dest, { cliVersion, packages: ordered.map((manifest) => manifest.name) });
}
