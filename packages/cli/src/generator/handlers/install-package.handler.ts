import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { assertKnownPackage, formatInstallPlan, type PackageInstallPlan, resolveInstallPlan } from '../domain/package-install-plan.js';
import { loadTemplatePackageManifests } from '../domain/package-manifest-loader.js';
import { formatSkippedPostMergeSteps } from '../domain/post-merge-banner.js';
import { readProjectLockfile } from '../domain/project-lockfile-io.js';
import { PROJECT_LOCKFILE_FILE } from '../domain/project-lockfile.js';
import {
  currentHead,
  type PostMergeContext,
  type PostMergeSteps,
  readMergeChanges,
  runPostMergeSteps,
} from './post-merge.handler.js';
import { renderProject } from './render-project.js';
import { commitAndMergeRendering, type UpgradeResult } from './upgrade.handler.js';

export interface InstallPackageOptions {
  /** Runs once after a merge that completed without conflict; never after a conflicted one. */
  afterMerge?: (context: PostMergeContext) => void;
  cliVersion: string;
  log?: (message: string) => void;
  /** Replaces the real install and codegen steps of the default post-merge flow (tests). */
  postMergeSteps?: PostMergeSteps;
  projectDir: string;
  requested: string;
  templatesDir: string;
}

export interface InstallPackageResult extends UpgradeResult {
  plan: PackageInstallPlan;
}

/**
 * `catalyst add <package>`: resolves the package and its requirements against the lockfile, prints
 * the plan, renders the scaffold plus the whole resulting set into a temporary directory, commits it
 * on `aurora/scaffold` and merges it. Every check that can fail runs before the first git write.
 */
export function installPackage(options: InstallPackageOptions): InstallPackageResult {
  const { cliVersion, projectDir, requested, templatesDir } = options;
  const log = options.log ?? (() => {});

  const catalog = loadTemplatePackageManifests(templatesDir);

  assertKnownPackage(catalog, requested);

  const lockfile = readProjectLockfile(projectDir);

  if (!lockfile) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} not found at the project root: without it the installed packages are unknown, so nothing was changed.`,
    );
  }

  if (lockfile.cliVersion !== cliVersion) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} records catalyst-cli ${lockfile.cliVersion} but this is ${cliVersion}: run "catalyst upgrade" first. "catalyst add" renders packages only at the version of the lockfile, so nothing was changed.`,
    );
  }

  const plan = resolveInstallPlan(catalog, lockfile.packages, requested);

  log(formatInstallPlan(plan));

  const manifests = catalog.filter((manifest) => plan.packages.includes(manifest.name));

  const renderedDir = fs.mkdtempSync(join(tmpdir(), 'catalyst-add-'));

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
        newlyInstalled: plan.added,
        projectDir,
        steps: options.postMergeSteps,
      });
    }

    return { ...result, plan };
  } finally {
    fs.rmSync(renderedDir, { force: true, recursive: true });
  }
}
