/** Helpers shared by the scaffold tests: fixture template trees and real git repositories. */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';

const GIT_IDENTITY = {
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_AUTHOR_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
};

/** The code under test commits with the caller's identity, so the tests provide one via env. */
export function setGitIdentityEnv(): void {
  Object.assign(process.env, GIT_IDENTITY);
}

export function clearGitIdentityEnv(): void {
  for (const name of Object.keys(GIT_IDENTITY)) delete process.env[name];
}

/** Writes `files` (relative path -> content) under `root`, creating parent directories. */
export function writeTree(root: string, files: Record<string, string>): void {
  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = join(root, relativePath);
    fs.mkdirSync(join(filePath, '..'), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
}

/** Runs git in `cwd` with a fixed identity, so no test depends on the machine's git config. */
export function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...GIT_IDENTITY },
  }).trim();
}

/**
 * A git repository holding `files`, one commit per call, tagged `tag` when given. Returns its
 * `file://` URL, the form a real remote takes, so a clone with `--depth` behaves as it does online.
 * Calling it again on the same `directory` adds a commit on top, for a later version.
 */
export function commitRepositoryTree(
  directory: string,
  files: Record<string, string>,
  tag?: string,
): string {
  const fresh = !fs.existsSync(join(directory, '.git'));

  fs.mkdirSync(directory, { recursive: true });
  if (fresh) git(directory, 'init', '-q', '-b', 'main');
  writeTree(directory, files);
  git(directory, 'add', '-A');
  git(directory, 'commit', '-q', '-m', `chore: ${tag ?? 'files'}`);
  if (tag) git(directory, 'tag', tag);

  return `file://${directory}`;
}

/**
 * A templates directory that links every entry of `templates` except `pipeline/`, which becomes a
 * fixture holding `sets` (relative path under `pipeline/` -> content). Calling it again on the same
 * `directory` with other content simulates a newer CLI whose set changed.
 */
export function templatesWithFixturePipeline(
  templates: string,
  directory: string,
  sets: Record<string, string>,
): string {
  fs.rmSync(directory, { force: true, recursive: true });
  fs.mkdirSync(directory, { recursive: true });

  for (const entry of fs.readdirSync(templates)) {
    if (entry !== 'pipeline') fs.symlinkSync(join(templates, entry), join(directory, entry));
  }

  writeTree(join(directory, 'pipeline'), sets);

  return directory;
}
