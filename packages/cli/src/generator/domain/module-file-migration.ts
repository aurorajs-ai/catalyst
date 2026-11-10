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

/**
 * Tracked files naming the old suffix anywhere. A fixed-string search keeps the pattern free of PCRE
 * and of CRLF/anchor pitfalls; `rewriteModuleSourceLines` decides which lines actually change.
 * `--no-color` because a user's `color.grep=always` would wrap each `-l` path in escape codes.
 * `git grep` exits 1 when nothing matches.
 */
function findCandidates(projectDir: string, git: ModuleMigrationGitRunner): string[] {
  try {
    return git(projectDir, ['grep', '-l', '-I', '-z', '--no-color', '-F', '-e', OLD_SUFFIX])
      .split('\0')
      .filter(Boolean);
  } catch (error) {
    if ((error as { status?: number }).status === 1) return [];
    throw error;
  }
}

/** Paths under `cliter` that git tracks; an untracked module file cannot go through `git mv`. */
function listTracked(projectDir: string, git: ModuleMigrationGitRunner): Set<string> {
  return new Set(git(projectDir, ['ls-files', '-z', '--', 'cliter']).split('\0').filter(Boolean));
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
 * name the old file, and carries the lock hashes of the files it rewrote, staging everything except
 * untracked module files, which are renamed on disk only. No version gate: it acts on what it
 * finds, so a rerun after a merge picks up late arrivals.
 * Every read and every parse runs before the first write, so a failure leaves the tree untouched.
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

  const tracked = listTracked(projectDir, git);
  const changes = new Map<string, { after: string; before: string }>();
  for (const path of findCandidates(projectDir, git)) {
    const before = fs.readFileSync(join(projectDir, path), 'utf8');
    const after = rewriteModuleSourceLines(before);
    if (after === before) continue;

    changes.set(path, { after, before });
  }

  const lockWrites = new Map<string, string>();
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

    if (changed) lockWrites.set(lockPath, JSON.stringify(lock, null, 2));
  }

  for (const file of oldFiles) {
    if (tracked.has(file)) git(projectDir, ['mv', file, toNewName(file)]);
    else fs.renameSync(join(projectDir, file), join(projectDir, toNewName(file)));
  }

  for (const [path, { after }] of changes) fs.writeFileSync(join(projectDir, path), after);
  for (const [lockPath, content] of lockWrites) fs.writeFileSync(join(projectDir, lockPath), content, 'utf8');

  const rewritten = [...changes.keys()].sort();
  const locksUpdated = [...lockWrites.keys()];
  const staged = [...rewritten, ...locksUpdated];
  for (let start = 0; start < staged.length; start += STAGE_CHUNK_SIZE) {
    git(projectDir, ['add', '--', ...staged.slice(start, start + STAGE_CHUNK_SIZE)]);
  }

  return { locksUpdated, renamed: oldFiles.map((file) => toNewName(file)), rewritten };
}
