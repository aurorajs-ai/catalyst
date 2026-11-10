import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';

import { sha1 } from '../engine/lock-file.js';

/** Runs git in `cwd`; throws on a non-zero exit. Injectable so tests and callers choose the runner. */
export type ModuleMigrationGitRunner = (cwd: string, args: string[]) => string;

export const defaultGitRunner: ModuleMigrationGitRunner = (cwd, args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

export interface ModuleFileMigrationResult {
  locksUpdated: string[];
  renamed: string[];
  rewritten: string[];
}

const OLD_SUFFIX = '.aurora.yaml';
const NEW_SUFFIX = '.module.yaml';
// A monorepo rewrites ~10k files: one `git add` with every path overflows the OS argument limit (E2BIG).
const STAGE_CHUNK_SIZE = 500;

// Anchored on the exact shapes the templates emit: a developer comment, or a `:82-108` line-range
// variant, never matches. `[ \t]` instead of `\s` so a match cannot swallow a line break.
const SOURCE_LINE = /^([ \t]*[*#][ \t]*@source cliter\/[a-z0-9-]+\/[a-z0-9-]+)\.aurora\.yaml([ \t]*)$/gm;
const DERIVED_LINE =
  /^([ \t]*\* Field schema for \w+, derived from cliter\/[a-z0-9-]+\/[a-z0-9-]+)\.aurora\.yaml\.$/gm;

/** Replaces only the suffix in the two template-emitted lines that name a module file. */
export function rewriteModuleSourceLines(content: string): string {
  return content
    .replaceAll(SOURCE_LINE, `$1${NEW_SUFFIX}$2`)
    .replaceAll(DERIVED_LINE, `$1${NEW_SUFFIX}.`);
}

/** The new hash only when the stored one matched the file before the rewrite; a modified file keeps its mark. */
export function nextLockIntegrity(stored: string, before: string, after: string): string {
  return stored === `sha1:${sha1(before)}` ? `sha1:${sha1(after)}` : stored;
}

function listDirectories(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** `cliter/<bc>/<module>.aurora.yaml`, exactly one level under each bounded-context folder, as the CLI reads them. */
function listOldModuleFiles(projectDir: string): string[] {
  return listDirectories(join(projectDir, 'cliter')).flatMap((bc) =>
    fs
      .readdirSync(join(projectDir, 'cliter', bc), { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(OLD_SUFFIX))
      .map((entry) => `cliter/${bc}/${entry.name}`),
  );
}

function toNewName(oldPath: string): string {
  return oldPath.slice(0, -OLD_SUFFIX.length) + NEW_SUFFIX;
}

/** Tracked files holding a line of either shape. `git grep` exits 1 when nothing matches. */
function findCandidates(projectDir: string, git: ModuleMigrationGitRunner): string[] {
  try {
    return git(projectDir, [
      'grep',
      '-l',
      '-I',
      '-z',
      '-P',
      '-e',
      SOURCE_LINE.source,
      '-e',
      DERIVED_LINE.source,
    ])
      .split('\0')
      .filter(Boolean);
  } catch (error) {
    if ((error as { status?: number }).status === 1) return [];
    throw error;
  }
}

function findLockPaths(projectDir: string): string[] {
  return listDirectories(join(projectDir, 'cliter')).flatMap((bc) =>
    listDirectories(join(projectDir, 'cliter', bc, '.locks')).flatMap((scope) =>
      fs
        .readdirSync(join(projectDir, 'cliter', bc, '.locks', scope))
        .filter((name) => name.endsWith('.lock.json'))
        .map((name) => `cliter/${bc}/.locks/${scope}/${name}`),
    ),
  );
}

interface LockDocument {
  files: Array<{ integrity: string; path: string }>;
}

/**
 * Renames every module definition to `<module>.module.yaml`, rewrites the two generated lines that
 * name the old file, and carries the lock hashes of the files it rewrote, staging everything. No
 * version gate: it acts on what it finds, so a rerun after a merge picks up late arrivals.
 * Throws before any change when both names exist for one module.
 */
export function migrateModuleFiles(options: {
  git: ModuleMigrationGitRunner;
  projectDir: string;
}): ModuleFileMigrationResult {
  const { git, projectDir } = options;
  const oldFiles = listOldModuleFiles(projectDir);

  const collisions = oldFiles.filter((file) => fs.existsSync(join(projectDir, toNewName(file))));
  if (collisions.length > 0) {
    throw new Error(
      collisions
        .map((file) => `Both "${file}" and "${toNewName(file)}" exist: keep one and run "catalyst upgrade" again.`)
        .join('\n'),
    );
  }

  for (const file of oldFiles) git(projectDir, ['mv', file, toNewName(file)]);

  const changes = new Map<string, { after: string; before: string }>();
  for (const path of findCandidates(projectDir, git)) {
    const before = fs.readFileSync(join(projectDir, path), 'utf8');
    const after = rewriteModuleSourceLines(before);
    if (after === before) continue;

    fs.writeFileSync(join(projectDir, path), after);
    changes.set(path, { after, before });
  }

  const locksUpdated: string[] = [];
  for (const lockPath of findLockPaths(projectDir)) {
    const lock = JSON.parse(fs.readFileSync(join(projectDir, lockPath), 'utf8')) as LockDocument;
    let changed = false;

    for (const entry of lock.files ?? []) {
      const change = changes.get(entry.path);
      if (!change) continue;

      const integrity = nextLockIntegrity(entry.integrity, change.before, change.after);
      if (integrity === entry.integrity) continue;

      entry.integrity = integrity;
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(join(projectDir, lockPath), JSON.stringify(lock, null, 2), 'utf8');
      locksUpdated.push(lockPath);
    }
  }

  const rewritten = [...changes.keys()].sort();
  const staged = [...rewritten, ...locksUpdated];
  for (let start = 0; start < staged.length; start += STAGE_CHUNK_SIZE) {
    git(projectDir, ['add', '--', ...staged.slice(start, start + STAGE_CHUNK_SIZE)]);
  }

  return { locksUpdated, renamed: oldFiles.map((file) => toNewName(file)), rewritten };
}
