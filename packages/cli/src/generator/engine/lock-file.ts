/**
 * Lock file management — tracks generated file integrity via SHA-1 to detect user-modified files.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import type { LockFile, Scope } from '../domain/model.ts';

import { BLUEPRINT_FOLDER, LOCK_JSON_VERSION } from '../domain/config.ts';

/**
 * SHA-1 hex digest. Used as the integrity primitive for the lockfile.
 * Not cryptographically strong — purpose is change detection, not security.
 */
export function sha1(content: string): string {
  return crypto.createHash('sha1').update(content).digest('hex');
}

/** Load lock files from `blueprint/{boundedContext}/.locks/{scope}/{moduleName}.lock.json`. */
export function loadLockFiles(
  boundedContextName: string,
  moduleName: string,
  scope: Scope,
  cwd: string = process.cwd(),
): LockFile[] {
  const lockPath = path.join(
    cwd,
    BLUEPRINT_FOLDER,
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
 * True when `relativePath`, joined onto `cwd` and resolved, still lands
 * INSIDE `cwd`. `path.resolve` (unlike `path.join`) treats a leading `/` as
 * an override back to filesystem root, so this also catches an absolute
 * path — not only a `../` traversal.
 */
function isContainedInCwd(cwd: string, relativePath: string): boolean {
  const resolvedCwd = path.resolve(cwd);
  const resolvedTarget = path.resolve(cwd, relativePath);
  return resolvedTarget === resolvedCwd || resolvedTarget.startsWith(resolvedCwd + path.sep);
}

/**
 * Merges a run's rendered lock entries into the lock it loaded (design.md D13,
 * Defect G). Replacing the whole `files` array (the previous behaviour) drops
 * any path the run did not render — an `excludedOperations` path
 * (`file-manager.ts` `continue`s before `writeFile`, the only place that
 * pushes to `result.lockFiles`) or a bounded-context file only ever patched
 * in place by `CodeWriter.addSeedPermissions()` (which never pushes at all).
 * The NEXT regen then reads the missing entry as "unmodified" and overwrites
 * the file with no `.origin` and no warning — the protection is silently
 * uninstalled by the very run that was supposed to maintain it.
 *
 * Per-path resolution:
 * - **Rendered this run** → replaced by the new integrity (unchanged behaviour).
 * - **Not rendered, but still on disk** → preserved verbatim. Both measured
 *   causes above land here.
 * - **Not rendered, and the file no longer exists on disk** → dropped. This is
 *   the one case where forgetting is correct (a rename or deletion) — without
 *   it the lock would grow forever.
 *
 * Rejected alternative (design.md D13): have every `CodeWriter` patcher push
 * its own lock entry. It fixes only the "patched in place" sub-case, and it
 * would make the lock claim TEMPLATE ownership of a file the templates do not
 * render — a false claim that would then produce misleading `.origin`
 * proposals. Merging at this single persistence seam has no such cost.
 *
 * Judgment Day round 1 (Security LOW, hardening): both loops below used to
 * trust `entry.path` unconditionally — a lock.json entry carrying a `../`
 * traversal or an absolute path could resolve outside `cwd`. If that path
 * happened to exist on disk, the entry survived into the merged lock as if
 * it were a normal generated file, and the rendered-side loop had no
 * existence check at all (any path was pushed unconditionally). Both loops
 * now reject a path that does not resolve inside `cwd`, before the
 * existing existence/dedup logic runs.
 */
export function mergeLockFiles(
  previousLockFiles: LockFile[],
  renderedLockFiles: LockFile[],
  cwd: string = process.cwd(),
): LockFile[] {
  const renderedByPath = new Map(renderedLockFiles.map((entry) => [entry.path, entry]));
  const seenPaths = new Set<string>();
  const merged: LockFile[] = [];

  for (const previous of previousLockFiles) {
    seenPaths.add(previous.path);
    if (!isContainedInCwd(cwd, previous.path)) continue;

    const rendered = renderedByPath.get(previous.path);
    if (rendered) {
      merged.push(rendered);
      continue;
    }

    if (fs.existsSync(path.join(cwd, previous.path))) {
      merged.push(previous);
    }
  }

  for (const rendered of renderedLockFiles) {
    if (seenPaths.has(rendered.path)) continue;
    if (!isContainedInCwd(cwd, rendered.path)) continue;
    merged.push(rendered);
  }

  return merged;
}

/** Save lock files to `blueprint/{boundedContext}/.locks/{scope}/{moduleName}.lock.json`. */
// eslint-disable-next-line max-params
export function saveLockFiles(
  boundedContextName: string,
  moduleName: string,
  previousLockFiles: LockFile[],
  renderedLockFiles: LockFile[],
  scope: Scope,
  cwd: string = process.cwd(),
): void {
  const dir = path.join(cwd, BLUEPRINT_FOLDER, boundedContextName, '.locks', scope);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const lockPath = path.join(dir, `${moduleName}.lock.json`);
  const mergedLockFiles = mergeLockFiles(previousLockFiles, renderedLockFiles, cwd);

  fs.writeFileSync(
    lockPath,
    JSON.stringify(
      {
        files: mergedLockFiles,
        version: LOCK_JSON_VERSION,
      },
      null,
      2,
    ),
    'utf8',
  );
}

export function findLockFile(
  lockFiles: LockFile[],
  relativePath: string,
): LockFile | undefined {
  // Normalize to posix separators for comparison
  const normalized =
    path.sep === '\\' ? relativePath.replaceAll('\\', '/') : relativePath;
  return lockFiles.find((lf) => lf.path === normalized);
}

/** True when the file's current content matches its lock entry — i.e. user did NOT modify it. */
export function isFileUnmodified(
  filePath: string,
  lockFiles: LockFile[],
  relativePath: string,
): boolean {
  const entry = findLockFile(lockFiles, relativePath);
  if (!entry) return true; // No lock entry → unmodified (allow overwrite)

  if (!fs.existsSync(filePath)) return true;

  const content = fs.readFileSync(filePath, 'utf8');
  return entry.integrity === `sha1:${sha1(content)}`;
}
