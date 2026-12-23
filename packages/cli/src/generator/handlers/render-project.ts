import * as fs from 'node:fs';
import { dirname, join } from 'node:path';

import { generateBackendComposition, orderPackageManifests } from '../domain/backend-composition.ts';
import { BLUEPRINT_FOLDER } from '../domain/config.ts';
import { generateFrontendComposition } from '../domain/frontend-composition.ts';
import { isModuleMcpExposed } from '../domain/schema-loader.ts';
import { renderPackageJson } from '../domain/package-json-composition.ts';
import {
  ownedBoundedContexts,
  PACKAGE_MANIFESTS_FOLDER,
  type PackageManifest,
} from '../domain/package-manifest.ts';
import { writeProjectLockfile } from '../domain/project-lockfile-io.ts';
import type { LockedPackage, LockfileChoices } from '../domain/project-lockfile.ts';
import { copyDirRecursive, mergeNavigationI18n } from './handler-utils.ts';
import { renderScaffold } from './monorepo.handler.ts';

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
  /** Destination under `blueprint/<bc>/`; `'.'` is the bounded-context folder itself. */
  readonly destination: string;
  /** Folder under `templates/backend/`, one subfolder per bounded context. */
  readonly folder: string;
  /** Files at the sidecar's root that belong to `blueprint/<bc>/` itself, not to `destination`. */
  readonly rootFiles: ReadonlySet<string>;
}

const SIDECARS: readonly Sidecar[] = [
  { destination: 'business-rules', folder: 'business-rules', rootFiles: new Set() },
  // The packager's `SIDECAR_ROOT_FILES` (`scripts/packager/lib/manual-sidecar.mjs`).
  { destination: 'manual', folder: 'manual', rootFiles: new Set(['actions.yaml', 'CONTEXT.md', 'processes.yaml']) },
  // `blueprint/<bc>/*.module.yaml` (`scripts/packager/lib/module-definitions-sidecar.mjs`): the generator reads
  // a relation target's YAML even when the target belongs to an installed package.
  { destination: '.', folder: 'module-definitions', rootFiles: new Set() },
  // `blueprint/<bc>/agents/*.agent` (`scripts/packager/lib/agents-sidecar.mjs`).
  { destination: 'agents', folder: 'agents', rootFiles: new Set() },
];

/** The sidecars of the package's own bounded contexts, under `blueprint/<bc>/`. */
function copySidecars(templatesDir: string, dest: string, manifest: PackageManifest): void {
  for (const boundedContext of ownedBoundedContexts(manifest)) {
    const boundedContextDir = join(dest, BLUEPRINT_FOLDER, boundedContext);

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
 * The `<bc>/<module>` keys of the package modules whose copied module YAML declares `hasMcp: true`. The
 * YAML is the single declaration: the manifest carries no flag of its own.
 */
function flaggedPackageModules(dest: string, manifests: PackageManifest[]): Set<string> {
  const flagged = new Set<string>();

  for (const manifest of manifests) {
    for (const [boundedContext, aggregates] of Object.entries(manifest.backend.aggregates)) {
      for (const { name } of aggregates) {
        if (isModuleMcpExposed(boundedContext, name, dest)) flagged.add(`${boundedContext}/${name}`);
      }
    }
  }

  return flagged;
}

/**
 * Renders the scaffold plus the package set `manifests` into `dest`: the scaffold copy, each
 * package's declared paths, the composition files and the `package.json` of both halves generated
 * from the whole set, the navigation i18n fragments, the sidecars, the choices the lockfile declares
 * (`choices`: the pipeline set `<ci>/<hosting>` and the mobile application; each none when absent)
 * and the lockfile listing the set.
 * A pure function of the templates, the set, the CLI version, the project name and the choices, so the
 * same inputs render the same bytes. `packageRoots` gives the template root of a package fetched from
 * a repository (by name). A render without a choice the lockfile declares makes the merge delete what
 * the project never changed, so the choices travel as one value from the lockfile.
 * Shared by `catalyst add`, `catalyst pipeline` and, with the locked set, `catalyst upgrade`. The
 * lockfile is written from `locked`, not from the manifests, so a `source` entry survives every
 * render; the choices are carried into it the same way. Throws naming a declared set the CLI does not ship.
 */
export function renderProject(
  templatesDir: string,
  dest: string,
  cliVersion: string,
  projectName: string,
  manifests: PackageManifest[],
  locked: LockedPackage[],
  packageRoots: ReadonlyMap<string, string> = new Map(),
  choices: LockfileChoices = {},
): void {
  const ordered = orderPackageManifests(manifests);
  // A package the CLI ships reads from `templatesDir`; a fetched one from the root it was cloned into.
  const rootOf = (manifest: PackageManifest): string => packageRoots.get(manifest.name) ?? templatesDir;

  renderScaffold(templatesDir, dest, cliVersion, projectName, choices);

  for (const manifest of ordered) {
    copyDeclaredPaths(rootOf(manifest), dest, manifest, 'backend');
    copyDeclaredPaths(rootOf(manifest), dest, manifest, 'frontend');
    copySidecars(rootOf(manifest), dest, manifest);
  }

  for (const [path, content] of Object.entries(generateBackendComposition(ordered, flaggedPackageModules(dest, ordered)))) {
    writeFile(join(dest, 'backend', path), content);
  }

  for (const [path, content] of Object.entries(generateFrontendComposition(ordered))) {
    writeFile(join(dest, 'frontend', path), content);
  }

  // A framework solution's manifest reaches the project as a file, so `catalyst generate` knows its
  // bounded contexts without fetching it again (ownership reads `blueprint/packages/`).
  for (const { name, source } of locked) {
    if (source === undefined) continue;

    const root = packageRoots.get(name);
    const published = (['backend', 'frontend'] as const)
      .map((half) => join(root ?? '', half, 'packages', name, 'package.yaml'))
      .find((file) => root !== undefined && fs.existsSync(file));

    if (!published) {
      throw new Error(`Package "${name}" is locked with a source (${source}) but no fetched tree carries its manifest.`);
    }

    writeFile(join(dest, BLUEPRINT_FOLDER, PACKAGE_MANIFESTS_FOLDER, `${name}.yaml`), fs.readFileSync(published, 'utf8'));
  }

  for (const half of ['backend', 'frontend'] as const) {
    const file = join(dest, half, 'package.json');

    writeFile(file, renderPackageJson(fs.readFileSync(file, 'utf8'), ordered, half));
  }

  for (const manifest of ordered) {
    mergeNavigationI18n(
      join(rootOf(manifest), 'frontend', 'navigation-i18n', manifest.name),
      join(dest, 'frontend'),
    );
  }

  if (choices.pipeline !== undefined) {
    const setDir = join(templatesDir, 'pipeline', ...choices.pipeline.split('/'));

    if (!fs.existsSync(setDir)) {
      throw new Error(`The lockfile declares pipeline set "${choices.pipeline}", which this catalyst-cli does not ship.`);
    }

    copyDirRecursive(setDir, dest);
  }

  writeProjectLockfile(dest, { ...choices, cliVersion, packages: locked });
}
