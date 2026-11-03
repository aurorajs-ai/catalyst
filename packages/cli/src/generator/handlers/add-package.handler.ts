/**
 * Dispatch behind `catalyst add <package>`: validates the workspace of every half the package
 * declares, then installs the backend half, the frontend half, the package's business rules and its
 * manual, in that order.
 */
import * as fs from 'node:fs';
import { join } from 'node:path';

import type { PackageDefinition } from '../domain/config.js';
import type { GenerationContext } from '../domain/model.js';

import { getBaseTemplatesDir } from '../engine/template-engine.js';
import { addBackPackage } from './back.handler.js';
import { addFrontPackage } from './front.handler.js';
import { copyDirRecursive, regenerateBusinessRulesIndex } from './handler-utils.js';

type PackageRunner = (
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
) => Promise<string | undefined>;

/**
 * The install steps, in run order: the two halves, then the business rules, then the manual. Injectable so a test
 * can observe order and flags without a real install.
 */
export interface PackageRunners {
  back: PackageRunner;
  businessRules: PackageRunner;
  front: PackageRunner;
  manual: PackageRunner;
}

/**
 * Copies the business-rule files of every bounded context of the package into the project's
 * `cliter/<bc>/business-rules/` (`members`, or `packageFolder` without members: the same set the
 * navigation i18n fragment uses), then regenerates the project's index from the `.md` on disk.
 *
 * Regenerates even when nothing was copied: the index is a pure function of the rule files, so
 * running it is always correct and the step has no branch. It lives here and not in a half because
 * it writes `cliter/` at the monorepo root, which belongs to neither `backend/` nor `frontend/`.
 */
export async function installPackageBusinessRules(
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
  regenerate: (root: string) => void = regenerateBusinessRulesIndex,
): Promise<string | undefined> {
  const { packageFolder } = definition;

  const monorepoRoot = process.cwd();
  const force = flags.force ?? false;
  const skipped: string[] = [];

  for (const boundedContext of definition.members?.length ? definition.members : [packageFolder]) {
    const sidecar = join(getBaseTemplatesDir(), 'backend', 'business-rules', boundedContext);
    if (!fs.existsSync(sidecar)) continue;

    skipped.push(
      ...copyDirRecursive(
        sidecar,
        join(monorepoRoot, 'cliter', boundedContext, 'business-rules'),
        force,
      ),
    );
  }

  regenerate(monorepoRoot);

  if (skipped.length > 0 && !force) {
    return `⚠ Skipped ${skipped.length} existing business-rule file(s): already installed or customised. --force overwrites them, your changes included.`;
  }

  return undefined;
}

/** Sidecar files that belong to `cliter/<bc>/`, not to its `manual/` (mirrors the packager's `SIDECAR_ROOT_FILES`). */
const MANUAL_SIDECAR_ROOT_FILES = new Set(['CONTEXT.md', 'processes.yaml']);

/**
 * Copies the sidecar of every bounded context of the package (same set as the business rules) from
 * `templates/backend/manual/<bc>/`: `processes.yaml` and `CONTEXT.md` go to the project's
 * `cliter/<bc>/`, everything else (language folders, `media/`) to `cliter/<bc>/manual/`. The
 * manual's `<!-- process: <id> -->` markers need the catalog next to it, or `manual:compile` fails.
 * Existing files are skipped and reported in one count; `--force` overwrites them. A file the sidecar does
 * not carry, such as a chapter the project wrote itself, is never touched. The manual has no index, so
 * nothing is regenerated.
 */
export async function installPackageManual(
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
  sidecarRoot: string = join(getBaseTemplatesDir(), 'backend', 'manual'),
): Promise<string | undefined> {
  const monorepoRoot = process.cwd();
  const force = flags.force ?? false;
  const skipped: string[] = [];

  for (const boundedContext of definition.members?.length ? definition.members : [definition.packageFolder]) {
    const sidecar = join(sidecarRoot, boundedContext);
    if (!fs.existsSync(sidecar)) continue;

    const boundedContextDir = join(monorepoRoot, 'cliter', boundedContext);
    const manualDir = join(boundedContextDir, 'manual');

    for (const entry of fs.readdirSync(sidecar, { withFileTypes: true })) {
      const source = join(sidecar, entry.name);

      if (entry.isDirectory()) {
        skipped.push(...copyDirRecursive(source, join(manualDir, entry.name), force));
        continue;
      }

      const targetDir = MANUAL_SIDECAR_ROOT_FILES.has(entry.name) ? boundedContextDir : manualDir;
      const target = join(targetDir, entry.name);
      if (!force && fs.existsSync(target)) {
        skipped.push(target);
        continue;
      }

      fs.mkdirSync(targetDir, { recursive: true });
      fs.copyFileSync(source, target);
    }
  }

  if (skipped.length > 0 && !force) {
    return `⚠ Skipped ${skipped.length} existing manual file(s): already installed or customised. --force overwrites them, your changes included.`;
  }

  return undefined;
}

const DEFAULT_RUNNERS: PackageRunners = {
  back: addBackPackage,
  businessRules: installPackageBusinessRules,
  front: addFrontPackage,
  manual: installPackageManual,
};

/**
 * Throws, before anything is copied, when a declared half has no workspace under the current
 * directory. Checking every half first means a wrong cwd leaves `backend/` and `frontend/`
 * untouched, instead of a backend copied next to a frontend that cannot receive its half.
 */
function assertWorkspaces(definition: PackageDefinition, monorepoRoot: string): void {
  const rootHint =
    'Run "catalyst add" from the monorepo root (the directory that contains the "backend/" and "frontend/" folders).';

  if (definition.halves.includes('back')) {
    const backendDir = join(monorepoRoot, 'backend');
    const expectedSrcDir = join(backendDir, 'src');
    if (!fs.existsSync(expectedSrcDir)) {
      throw new Error(
        `Expected a backend workspace at "${backendDir}" (looking for "${expectedSrcDir}"), ` +
          `but that directory does not exist. ${rootHint}`,
      );
    }
  }

  if (definition.halves.includes('front')) {
    const frontendDir = join(monorepoRoot, 'frontend');
    const expectedSrcDir = join(frontendDir, 'src');
    if (!fs.existsSync(expectedSrcDir)) {
      throw new Error(
        `Expected a frontend workspace at "${frontendDir}" (looking for "${expectedSrcDir}"), ` +
          `but that directory does not exist. ${rootHint}`,
      );
    }

    // Checked here and not by the installer: `new Project({ tsConfigFilePath })` would throw
    // after the copy and leave a partial install.
    const expectedTsConfig = join(frontendDir, 'tsconfig.json');
    if (!fs.existsSync(expectedTsConfig)) {
      throw new Error(
        `Expected a TypeScript configuration at "${expectedTsConfig}", ` +
          `but that file does not exist. ${rootHint}`,
      );
    }
  }
}

/**
 * Installs every half `definition.halves` declares, then the package's business rules. Backend
 * first: the frontend's `graphql-codegen` reads `../backend/src/**\/*.graphql`, which arrive with
 * the backend copy. A failing step stops the ones after it; re-running converges because copies
 * skip existing files and every installer is idempotent.
 *
 * @returns the post-install messages of the steps that produced one, joined by newlines.
 */
export async function addPackage(
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
  runners: PackageRunners = DEFAULT_RUNNERS,
): Promise<string | undefined> {
  assertWorkspaces(definition, process.cwd());

  const messages: string[] = [];

  if (definition.halves.includes('back')) {
    const message = await runners.back(definition, flags);
    if (message) messages.push(message);
  }

  if (definition.halves.includes('front')) {
    const message = await runners.front(definition, flags);
    if (message) messages.push(message);
  }

  const rulesMessage = await runners.businessRules(definition, flags);
  if (rulesMessage) messages.push(rulesMessage);

  const manualMessage = await runners.manual(definition, flags);
  if (manualMessage) messages.push(manualMessage);

  return messages.length > 0 ? messages.join('\n') : undefined;
}
