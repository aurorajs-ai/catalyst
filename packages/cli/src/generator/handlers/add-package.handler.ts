/**
 * Dispatch behind `catalyst add <package>`: validates the workspace of every half the package
 * declares, then installs the backend half before the frontend half.
 */
import * as fs from 'node:fs';
import { join } from 'node:path';

import type { PackageDefinition } from '../domain/config.js';
import type { GenerationContext } from '../domain/model.js';

import { addBackPackage } from './back.handler.js';
import { addFrontPackage } from './front.handler.js';

type HalfRunner = (
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
) => Promise<string | undefined>;

/** The two half-runners. Injectable so a test can observe order and flags without a real install. */
export interface PackageHalfRunners {
  back: HalfRunner;
  front: HalfRunner;
}

const DEFAULT_RUNNERS: PackageHalfRunners = {
  back: addBackPackage,
  front: addFrontPackage,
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
 * Installs every half `definition.halves` declares. Backend first: the frontend's
 * `graphql-codegen` reads `../backend/src/**\/*.graphql`, which arrive with the backend copy.
 * A backend failure stops the install before the frontend half; re-running converges because
 * copies skip existing files and every installer is idempotent.
 *
 * @returns the post-install messages of the halves that produced one, joined by newlines.
 */
export async function addPackage(
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
  runners: PackageHalfRunners = DEFAULT_RUNNERS,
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

  return messages.length > 0 ? messages.join('\n') : undefined;
}
