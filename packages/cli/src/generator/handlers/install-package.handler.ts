import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { assertKnownPackage, formatInstallPlan, type PackageInstallPlan, resolveInstallPlan } from '../domain/package-install-plan.js';
import { loadTemplatePackageManifests } from '../domain/package-manifest-loader.js';
import { readProjectLockfile } from '../domain/project-lockfile-io.js';
import { PROJECT_LOCKFILE_FILE } from '../domain/project-lockfile.js';
import { renderProject } from './render-project.js';
import { commitAndMergeRendering, type UpgradeResult } from './upgrade.handler.js';

export interface InstallPackageOptions {
  /** Runs once after a merge that completed without conflict; never after a conflicted one. */
  afterMerge?: (context: { plan: PackageInstallPlan; projectDir: string }) => void;
  cliVersion: string;
  log?: (message: string) => void;
  projectDir: string;
  requested: string;
  templatesDir: string;
}

export interface InstallPackageResult extends UpgradeResult {
  plan: PackageInstallPlan;
}

/** The steps that live outside the branch (dependency install, `.env` keys, GraphQL types, banner). */
function runPostMergeSteps(): void {
  // Nothing runs here yet: the post-merge steps plug in at this call point.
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

  const renderedDir = fs.mkdtempSync(join(tmpdir(), 'catalyst-add-'));

  try {
    renderProject(
      templatesDir,
      renderedDir,
      cliVersion,
      catalog.filter((manifest) => plan.packages.includes(manifest.name)),
    );

    const result = commitAndMergeRendering(projectDir, renderedDir, cliVersion);

    if (result.status === 'merged') (options.afterMerge ?? runPostMergeSteps)({ plan, projectDir });

    return { ...result, plan };
  } finally {
    fs.rmSync(renderedDir, { force: true, recursive: true });
  }
}
