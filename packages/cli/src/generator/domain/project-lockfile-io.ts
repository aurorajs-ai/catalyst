import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  PROJECT_LOCKFILE_FILE,
  type ProjectLockfile,
  parseProjectLockfile,
  serializeProjectLockfile,
} from './project-lockfile.js';

/** Reads the lockfile at the root of `projectDir`; `undefined` when the project has none. */
export function readProjectLockfile(projectDir: string): ProjectLockfile | undefined {
  const file = join(projectDir, PROJECT_LOCKFILE_FILE);

  if (!existsSync(file)) return undefined;

  try {
    return parseProjectLockfile(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${PROJECT_LOCKFILE_FILE}: ${(error as Error).message}`);
  }
}

export function writeProjectLockfile(projectDir: string, lockfile: ProjectLockfile): void {
  writeFileSync(join(projectDir, PROJECT_LOCKFILE_FILE), serializeProjectLockfile(lockfile));
}
