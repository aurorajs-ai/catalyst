/**
 * Lock file management for tracking generated file integrity.
 * Uses SHA-1 hashes to detect user-modified files and avoid accidental overwrites.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import type { LockFile, Scope } from '../domain/model.js';

import { LOCK_JSON_VERSION } from '../domain/config.js';

/** Compute SHA-1 hash of a string. */
export function sha1(content: string): string {
  return crypto.createHash('sha1').update(content).digest('hex');
}

/**
 * Load lock files from `cliter/{boundedContext}/.locks/{scope}/{moduleName}.lock.json`.
 */
export function loadLockFiles(
  boundedContextName: string,
  moduleName: string,
  scope: Scope,
  cwd: string = process.cwd(),
): LockFile[] {
  const lockPath = path.join(
    cwd,
    'cliter',
    boundedContextName,
    '.locks',
    scope,
    `${moduleName}.lock.json`,
  );

  if (!fs.existsSync(lockPath)) {
    return [];
  }

  try {
    const raw = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    return Array.isArray(raw.files) ? raw.files : [];
  } catch {
    return [];
  }
}

/**
 * Save lock files to `cliter/{boundedContext}/.locks/{scope}/{moduleName}.lock.json`.
 */
// eslint-disable-next-line max-params
export function saveLockFiles(
  boundedContextName: string,
  moduleName: string,
  lockFiles: LockFile[],
  scope: Scope,
  cwd: string = process.cwd(),
): void {
  const dir = path.join(cwd, 'cliter', boundedContextName, '.locks', scope);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const lockPath = path.join(dir, `${moduleName}.lock.json`);

  fs.writeFileSync(
    lockPath,
    JSON.stringify(
      {
        files: lockFiles,
        version: LOCK_JSON_VERSION,
      },
      null,
      2,
    ),
    'utf8',
  );
}

/**
 * Find a lock file entry by relative file path.
 */
export function findLockFile(
  lockFiles: LockFile[],
  relativePath: string,
): LockFile | undefined {
  // Normalize to posix separators for comparison
  const normalized =
    path.sep === '\\' ? relativePath.replaceAll('\\', '/') : relativePath;
  return lockFiles.find((lf) => lf.path === normalized);
}

/**
 * Check if a file's current content matches its lock file integrity hash.
 * Returns true if the file has NOT been modified by the user.
 */
export function isFileUnmodified(
  filePath: string,
  lockFiles: LockFile[],
  relativePath: string,
): boolean {
  const entry = findLockFile(lockFiles, relativePath);
  if (!entry) return true; // No lock entry → treat as unmodified (allow overwrite)

  if (!fs.existsSync(filePath)) return true;

  const content = fs.readFileSync(filePath, 'utf8');
  return entry.integrity === `sha1:${sha1(content)}`;
}
