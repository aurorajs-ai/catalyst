import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import type { PackageManifest } from '../domain/package-manifest.ts';

import { SCAFFOLD_BRANCH } from '../domain/config.ts';
import { loadPackageSet } from '../domain/package-manifest-loader.ts';
import { fetchPackageSources, lockedSourceEntries } from '../domain/package-source-fetch.ts';
import { readProjectLockfile } from '../domain/project-lockfile-io.ts';
import {
  type LockedPackage,
  type LockfileChoices,
  lockedPackageNames,
  lockfileChoices,
  PROJECT_LOCKFILE_FILE,
  PROJECT_LOCKFILE_NOT_FOUND,
  type ProjectLockfile,
} from '../domain/project-lockfile.ts';
import {
  currentHead,
  logPendingPostMergeSteps,
  type PostMergeContext,
  type PostMergeSteps,
  readMergeChanges,
  runPostMergeSteps,
} from './post-merge.handler.ts';
import { renderProject } from './render-project.ts';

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

/** Refuses a repository without `aurora/scaffold`; `catalyst add` and `catalyst upgrade` both need it. */
function assertScaffoldBranch(projectDir: string): void {
  if (scaffoldBranchExists(projectDir)) return;

  throw new Error(
    `Branch "${SCAFFOLD_BRANCH}" not found: this project was not created with a catalyst that records its scaffold. A clone gets the branch with "git fetch origin ${SCAFFOLD_BRANCH}:${SCAFFOLD_BRANCH}".`,
  );
}

/** Tracked files with staged or unstaged changes; untracked files do not count as changes. */
function changedTrackedFiles(projectDir: string): string[] {
  return git(projectDir, ['diff', '--name-only', 'HEAD']).split('\n').filter(Boolean);
}

function assertCleanWorkingTree(projectDir: string): void {
  const changed = changedTrackedFiles(projectDir);
  if (changed.length === 0) return;

  throw new Error(
    `The working tree has uncommitted changes:\n${changed.map((file) => `  ${file}`).join('\n')}\nCommit or stash them, then run "catalyst upgrade" again. Nothing was changed.`,
  );
}

/** The tip of `aurora/scaffold`, or `''` when the branch is missing (`commitScaffold` then refuses). */
function scaffoldTip(projectDir: string): string {
  if (!scaffoldBranchExists(projectDir)) return '';

  return git(projectDir, ['rev-parse', `refs/heads/${SCAFFOLD_BRANCH}`]);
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
  assertScaffoldBranch(projectDir);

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
 * The name of the project folder, which `catalyst new` gave the board. The rendering goes through a
 * temporary directory, and a linked worktree has a folder of its own, so the name comes from the
 * main checkout: the first entry of `git worktree list`.
 */
function projectFolderName(projectDir: string): string {
  const mainWorktree = git(projectDir, ['worktree', 'list', '--porcelain']).split('\n')[0];
  return basename(mainWorktree.replace(/^worktree /, ''));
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

export interface RenderAndMergeOptions {
  /** Runs once after a merge that completed without conflict; never after a conflicted one. */
  afterMerge?: (context: PostMergeContext) => void;
  cliVersion: string;
  /** Names of the packages whose valued `.env` keys the post-merge steps write. */
  envPackages: string[];
  /**
   * What the lockfile declares besides its packages (pipeline set, mobile application): the rendering
   * holds their files and records them. Required, so a caller cannot render without a choice.
   */
  choices: LockfileChoices;
  /** The lockfile entries the rendering records, `source` entries included. */
  locked: LockedPackage[];
  log?: (message: string) => void;
  /** The whole package set the rendering holds. */
  manifests: PackageManifest[];
  /** Template root of each package fetched from its repository, by name; the rest read `templatesDir`. */
  packageRoots?: ReadonlyMap<string, string>;
  /** Replaces the real install and codegen steps of the default post-merge flow (tests). */
  postMergeSteps?: PostMergeSteps;
  projectDir: string;
  templatesDir: string;
  /** Prefix of the temporary directory the rendering goes through. */
  tempPrefix: string;
}

/**
 * The tail `catalyst add` and `catalyst upgrade` share: renders the scaffold plus `manifests` into a
 * temporary directory, commits and merges it, then either runs the post-merge steps (clean merge) or
 * prints what is left to do by hand, `.env` keys included (conflicted merge: the steps and the keys
 * wait for the developer, because a rerun after the resolution is "up to date").
 */
export function renderAndMergeProject(options: RenderAndMergeOptions): UpgradeResult {
  const { cliVersion, envPackages, locked, manifests, projectDir, templatesDir } = options;
  const log = options.log ?? (() => {});
  const renderedDir = fs.mkdtempSync(join(tmpdir(), options.tempPrefix));

  try {
    renderProject(templatesDir, renderedDir, cliVersion, projectFolderName(projectDir), manifests, locked, options.packageRoots, options.choices);

    const beforeHead = currentHead(projectDir);
    const beforeScaffoldTip = scaffoldTip(projectDir);
    const result = commitAndMergeRendering(projectDir, renderedDir, cliVersion);

    if (result.status === 'conflicts') {
      logPendingPostMergeSteps(
        {
          // The merge stays uncommitted, so the rendering is measured against the previous scaffold tip.
          changes: readMergeChanges(projectDir, beforeScaffoldTip, `refs/heads/${SCAFFOLD_BRANCH}`),
          envPackages,
          log,
          manifests,
          projectDir,
        },
        'The post-merge steps did not run. After resolving the conflicts and committing, run:',
      );
    }

    if (result.status === 'merged') {
      (options.afterMerge ?? runPostMergeSteps)({
        changes: readMergeChanges(projectDir, beforeHead),
        envPackages,
        log,
        manifests,
        projectDir,
        steps: options.postMergeSteps,
      });
    }

    return result;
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

/** Fails, before any write, when the lockfile locks a package that no manifest of the running CLI (or fetched source) carries. */
export function assertLockedPackagesShipped(
  lockfile: ProjectLockfile,
  catalog: PackageManifest[],
  cliVersion: string,
): void {
  const unshipped = lockedPackageNames(lockfile).filter(
    (name) => !catalog.some((manifest) => manifest.name === name),
  );

  if (unshipped.length > 0) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} locks ${unshipped.map((name) => `"${name}"`).join(', ')}, which catalyst-cli ${cliVersion} no longer ships: nothing was changed. See "A framework solution" in the catalyst-cli README for a framework solution, which is locked with its "source", or "Leave a package the CLI no longer ships" for a package the project takes over.`,
    );
  }
}

/**
 * `catalyst upgrade`: renders the scaffold, the pipeline set and the mobile application the lockfile
 * declares (none when it declares none) plus every package the lockfile lists, with the running
 * CLI (so the lockfile ends up naming its version), commits it on `aurora/scaffold`, merges it and
 * runs the post-merge steps; the valued `.env` keys of every locked package are written when absent.
 * A project without the lockfile, without `aurora/scaffold`, with uncommitted changes to tracked
 * files, or one that locks a package this CLI no longer ships, is refused before any write. Locked
 * packages are never rendered as a subset: the merge would delete the files of the missing ones.
 */
export function upgradeProject(options: UpgradeProjectOptions): UpgradeResult {
  const { cliVersion, projectDir, templatesDir } = options;
  const lockfile = readProjectLockfile(projectDir);

  if (!lockfile) {
    throw new Error(PROJECT_LOCKFILE_NOT_FOUND);
  }

  // The local assertions write nothing and cost nothing: they run before any network fetch.
  assertScaffoldBranch(projectDir);
  assertCleanWorkingTree(projectDir);

  // Every source entry is fetched at the running version before the first git write.
  const fetched = fetchPackageSources(lockedSourceEntries(lockfile), cliVersion);

  try {
    const set = loadPackageSet(templatesDir, [...fetched.rootByName.values()]);
    const catalog = set.map((entry) => entry.manifest);
    const lockedNames = lockedPackageNames(lockfile);

    assertLockedPackagesShipped(lockfile, catalog, cliVersion);

    const manifests = catalog.filter((manifest) => lockedNames.includes(manifest.name));

    return renderAndMergeProject({
      afterMerge: options.afterMerge,
      choices: lockfileChoices(lockfile),
      cliVersion,
      envPackages: lockedNames,
      locked: lockfile.packages,
      log: options.log,
      manifests,
      packageRoots: fetched.rootByName,
      postMergeSteps: options.postMergeSteps,
      projectDir,
      templatesDir,
      tempPrefix: 'catalyst-upgrade-',
    });
  } finally {
    fetched.dispose();
  }
}
