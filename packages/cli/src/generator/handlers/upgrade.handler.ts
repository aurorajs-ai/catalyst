import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SCAFFOLD_BRANCH } from '../domain/config.js';
import { renderScaffold } from './monorepo.handler.js';

export interface UpgradeResult {
  conflicts: string[];
  status: 'conflicts' | 'merged' | 'up-to-date';
}

function git(cwd: string, args: string[], env?: NodeJS.ProcessEnv): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: env ? { ...process.env, ...env } : process.env,
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
}

function scaffoldBranchExists(projectDir: string): boolean {
  const result = spawnSync(
    'git',
    ['rev-parse', '--verify', '--quiet', `refs/heads/${SCAFFOLD_BRANCH}`],
    { cwd: projectDir },
  );
  return result.status === 0;
}

function scaffoldIsMerged(projectDir: string): boolean {
  const result = spawnSync(
    'git',
    ['merge-base', '--is-ancestor', `refs/heads/${SCAFFOLD_BRANCH}`, 'HEAD'],
    { cwd: projectDir },
  );
  return result.status === 0;
}

/**
 * Commits the rendering in `renderedDir` on `aurora/scaffold` as a child of its tip. Plumbing only
 * (a temporary index, `commit-tree`, `update-ref`), so the checked-out branch and its working tree
 * stay untouched until the merge. The `.gitignore` files inside the rendering apply to the `add`,
 * as they did in the project.
 */
export function commitScaffold(
  projectDir: string,
  renderedDir: string,
  cliVersion: string,
): 'committed' | 'up-to-date' {
  if (!scaffoldBranchExists(projectDir)) {
    throw new Error(
      `Branch "${SCAFFOLD_BRANCH}" not found: this project was not created with a catalyst that records its scaffold. A clone gets the branch with "git fetch origin ${SCAFFOLD_BRANCH}:${SCAFFOLD_BRANCH}".`,
    );
  }

  const gitDir = git(projectDir, ['rev-parse', '--absolute-git-dir']);
  const indexDir = fs.mkdtempSync(join(tmpdir(), 'catalyst-scaffold-index-'));

  try {
    const indexEnv = { GIT_INDEX_FILE: join(indexDir, 'index') };
    git(renderedDir, [`--git-dir=${gitDir}`, `--work-tree=${renderedDir}`, 'add', '-A'], indexEnv);
    const tree = git(renderedDir, [`--git-dir=${gitDir}`, 'write-tree'], indexEnv);

    const tip = git(projectDir, ['rev-parse', `refs/heads/${SCAFFOLD_BRANCH}`]);
    if (tree === git(projectDir, ['rev-parse', `${tip}^{tree}`])) return 'up-to-date';

    const commit = git(projectDir, [
      'commit-tree',
      tree,
      '-p',
      tip,
      '-m',
      `chore(scaffold): catalyst-cli ${cliVersion}`,
    ]);
    git(projectDir, ['update-ref', `refs/heads/${SCAFFOLD_BRANCH}`, commit, tip]);
    return 'committed';
  } finally {
    fs.rmSync(indexDir, { force: true, recursive: true });
  }
}

/**
 * Merges `aurora/scaffold` into the checked-out branch. Returns the conflicted paths, leaving the
 * merge in progress for the developer; any other failure (for example local changes the merge
 * would overwrite) throws with git's own message.
 */
export function mergeScaffold(projectDir: string): string[] {
  const merge = spawnSync('git', ['merge', '--no-edit', SCAFFOLD_BRANCH], {
    cwd: projectDir,
    encoding: 'utf8',
  });
  if (merge.status === 0) return [];

  const conflicts = git(projectDir, ['diff', '--name-only', '--diff-filter=U'])
    .split('\n')
    .filter(Boolean);
  if (conflicts.length === 0) {
    throw new Error(`git merge ${SCAFFOLD_BRANCH} failed:\n${merge.stderr || merge.stdout}`);
  }

  return conflicts;
}

/**
 * Commits the rendering in `renderedDir` on `aurora/scaffold` and merges it into the checked-out
 * branch. The tip advances before the merge, so an equal rendering only means up to date once HEAD
 * holds it; otherwise the merge runs again.
 */
export function commitAndMergeRendering(
  projectDir: string,
  renderedDir: string,
  cliVersion: string,
): UpgradeResult {
  if (
    commitScaffold(projectDir, renderedDir, cliVersion) === 'up-to-date' &&
    scaffoldIsMerged(projectDir)
  ) {
    return { conflicts: [], status: 'up-to-date' };
  }

  const conflicts = mergeScaffold(projectDir);
  return { conflicts, status: conflicts.length > 0 ? 'conflicts' : 'merged' };
}

/** Renders the scaffold of `templatesDir` into a temporary directory, commits it and merges it. */
export function upgradeScaffold(
  projectDir: string,
  templatesDir: string,
  cliVersion: string,
): UpgradeResult {
  const renderedDir = fs.mkdtempSync(join(tmpdir(), 'catalyst-scaffold-'));

  try {
    renderScaffold(templatesDir, renderedDir, cliVersion);

    return commitAndMergeRendering(projectDir, renderedDir, cliVersion);
  } finally {
    fs.rmSync(renderedDir, { force: true, recursive: true });
  }
}
