import type { PostMergeContext, PostMergeSteps } from './post-merge.handler.js';

import { assertKnownPackage, formatInstallPlan, type PackageInstallPlan, resolveInstallPlan } from '../domain/package-install-plan.js';
import { loadTemplatePackageManifests } from '../domain/package-manifest-loader.js';
import { readProjectLockfile } from '../domain/project-lockfile-io.js';
import { PROJECT_LOCKFILE_FILE, PROJECT_LOCKFILE_NOT_FOUND } from '../domain/project-lockfile.js';
import { renderAndMergeProject, type UpgradeResult } from './upgrade.handler.js';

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
    throw new Error(PROJECT_LOCKFILE_NOT_FOUND);
  }

  if (lockfile.cliVersion !== cliVersion) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} records catalyst-cli ${lockfile.cliVersion} but this is ${cliVersion}: run "catalyst upgrade" first. "catalyst add" renders packages only at the version of the lockfile, so nothing was changed.`,
    );
  }

  const plan = resolveInstallPlan(catalog, lockfile.packages, requested);

  log(formatInstallPlan(plan));

  const manifests = catalog.filter((manifest) => plan.packages.includes(manifest.name));

  const result = renderAndMergeProject({
    afterMerge: options.afterMerge,
    cliVersion,
    envPackages: plan.added,
    log,
    manifests,
    postMergeSteps: options.postMergeSteps,
    projectDir,
    templatesDir,
    tempPrefix: 'catalyst-add-',
  });

  return { ...result, plan };
}
