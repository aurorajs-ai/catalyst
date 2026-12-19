import type { PostMergeContext, PostMergeSteps } from './post-merge.handler.ts';

import { assertKnownPackage, formatInstallPlan, type PackageInstallPlan, resolveInstallPlan } from '../domain/package-install-plan.ts';
import { loadPackageSet, loadTemplatePackageManifests } from '../domain/package-manifest-loader.ts';
import { fetchPackageSources, lockedSourceEntries } from '../domain/package-source-fetch.ts';
import { readProjectLockfile } from '../domain/project-lockfile-io.ts';
import {
  lockedPackageNames,
  lockfileChoices,
  PROJECT_LOCKFILE_FILE,
  PROJECT_LOCKFILE_NOT_FOUND,
} from '../domain/project-lockfile.ts';
import { renderAndMergeProject, type UpgradeResult } from './upgrade.handler.ts';

export interface InstallPackageOptions {
  /** Runs once after a merge that completed without conflict; never after a conflicted one. */
  afterMerge?: (context: PostMergeContext) => void;
  cliVersion: string;
  /** Git URL of a package the CLI does not ship (`catalyst add <package> --from <url>`). */
  from?: string;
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
 * on `aurora/scaffold` and merges it. With `from`, the package is fetched from that repository at the
 * tag equal to `cliVersion` and recorded in the lockfile with its `source`; every `source` entry the
 * lockfile already holds is fetched too. Every check that can fail runs before the first git write.
 */
export function installPackage(options: InstallPackageOptions): InstallPackageResult {
  const { cliVersion, from, projectDir, requested, templatesDir } = options;
  const log = options.log ?? (() => {});

  const lockfile = readProjectLockfile(projectDir);

  if (!lockfile) {
    throw new Error(PROJECT_LOCKFILE_NOT_FOUND);
  }

  if (lockfile.cliVersion !== cliVersion) {
    throw new Error(
      `${PROJECT_LOCKFILE_FILE} records catalyst-cli ${lockfile.cliVersion} but this is ${cliVersion}: run "catalyst upgrade" first. "catalyst add" renders packages only at the version of the lockfile, so nothing was changed.`,
    );
  }

  const entries = lockedSourceEntries(lockfile);

  if (from !== undefined) {
    if (loadTemplatePackageManifests(templatesDir).some((manifest) => manifest.name === requested)) {
      throw new Error(
        `"${requested}" is a package catalyst-cli ships: it cannot come from a repository, so nothing was changed. Run "catalyst add ${requested}" without --from.`,
      );
    }

    const locked = entries.find((entry) => entry.name === requested);

    if (locked === undefined) {
      entries.push({ name: requested, source: from });
    } else if (locked.source !== from) {
      throw new Error(
        `"${requested}" is already locked with the source ${locked.source}, which differs from ${from}: nothing was changed. The source of a locked package is changed by editing ${PROJECT_LOCKFILE_FILE}.`,
      );
    }
  }

  const fetched = fetchPackageSources(entries, cliVersion);

  try {
    const catalog = loadPackageSet(templatesDir, [...fetched.rootByName.values()]).map((entry) => entry.manifest);

    assertKnownPackage(catalog, requested);

    const plan = resolveInstallPlan(catalog, lockedPackageNames(lockfile), requested);

    log(formatInstallPlan(plan));

    const manifests = catalog.filter((manifest) => plan.packages.includes(manifest.name));
    const sourceOf = new Map(entries.map((entry) => [entry.name, entry.source]));

    const result = renderAndMergeProject({
      afterMerge: options.afterMerge,
      choices: lockfileChoices(lockfile),
      cliVersion,
      envPackages: plan.added,
      locked: plan.packages.map((name) => {
        const source = sourceOf.get(name);

        return source === undefined ? { name } : { name, source };
      }),
      log,
      manifests,
      packageRoots: fetched.rootByName,
      postMergeSteps: options.postMergeSteps,
      projectDir,
      templatesDir,
      tempPrefix: 'catalyst-add-',
    });

    return { ...result, plan };
  } finally {
    fetched.dispose();
  }
}
