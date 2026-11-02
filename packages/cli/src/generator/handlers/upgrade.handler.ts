import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SCAFFOLD_BRANCH } from '../domain/config.js';
import { loadTemplatePackageManifests } from '../domain/package-manifest-loader.js';
import { formatSkippedPostMergeSteps } from '../domain/post-merge-banner.js';
import { readProjectLockfile } from '../domain/project-lockfile-io.js';
import { PROJECT_LOCKFILE_FILE } from '../domain/project-lockfile.js';
import { renderScaffold } from './monorepo.handler.js';
import {
  currentHead,
  type PostMergeContext,
  type PostMergeSteps,
  readMergeChanges,
  runPostMergeSteps,
} from './post-merge.handler.js';
import { renderProject } from './render-project.js';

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

export interface UpgradeProjectOptions {
  /** Runs once after a merge that completed without conflict; never after a conflicted one. */
  afterMerge?: (context: PostMergeContext) => void;
  cliVersion: string;
  log?: (message: string) => void;
  /** Replaces the real install and codegen steps of the default post-merge flow (tests). */
  postMergeSteps?: PostMergeSteps;
  projectDir: string;
  templatesDir: string;
}

/**
 * `catalyst upgrade`: renders the scaffold plus every package the lockfile lists, with the running
 * CLI (so the lockfile ends up naming its version), commits it on `aurora/scaffold`, merges it and
 * runs the post-merge steps. A project without the lockfile, or one that locks a package this CLI no
 * longer ships, is refused before any git write: rendering a subset would delete the missing files.
 */
export function upgradeProject(options: UpgradeProjectOptions): UpgradeResult {
  const { cliVersion, projectDir, templatesDir } = options;
  const log = options.log ?? (() => {});

  const lockfile = readProjectLockfile(projectDir);

  if (!lockfile) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} not found at the project root: without it the installed packages are unknown, so nothing was changed.`,
    );
  }

  const catalog = loadTemplatePackageManifests(templatesDir);
  const unshipped = lockfile.packages.filter(
    (name) => !catalog.some((manifest) => manifest.name === name),
  );

  if (unshipped.length > 0) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} locks ${unshipped.map((name) => `"${name}"`).join(', ')}, which catalyst-cli ${cliVersion} no longer ships: nothing was changed.`,
    );
  }

  const manifests = catalog.filter((manifest) => lockfile.packages.includes(manifest.name));
  const renderedDir = fs.mkdtempSync(join(tmpdir(), 'catalyst-upgrade-'));

  try {
    renderProject(templatesDir, renderedDir, cliVersion, manifests);

    const beforeHead = currentHead(projectDir);
    const result = commitAndMergeRendering(projectDir, renderedDir, cliVersion);

    if (result.status === 'conflicts') log(formatSkippedPostMergeSteps());

    if (result.status === 'merged') {
      (options.afterMerge ?? runPostMergeSteps)({
        changes: readMergeChanges(projectDir, beforeHead),
        log,
        manifests,
        newlyInstalled: [],
        projectDir,
        steps: options.postMergeSteps,
      });
    }

    return result;
  } finally {
    fs.rmSync(renderedDir, { force: true, recursive: true });
  }
}
