import select from '@inquirer/select';
import { Command } from '@oclif/core';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { PostMergeSteps } from '../../generator/handlers/post-merge.handler.ts';

import { SCAFFOLD_BRANCH } from '../../generator/domain/config.ts';
import { loadPackageSet } from '../../generator/domain/package-manifest-loader.ts';
import { fetchPackageSources, lockedSourceEntries } from '../../generator/domain/package-source-fetch.ts';
import { readProjectLockfile } from '../../generator/domain/project-lockfile-io.ts';
import {
  lockedPackageNames,
  lockfileChoices,
  PROJECT_LOCKFILE_FILE,
  PROJECT_LOCKFILE_NOT_FOUND,
} from '../../generator/domain/project-lockfile.ts';
import { getBaseTemplatesDir } from '../../generator/engine/template-engine.ts';
import { assertLockedPackagesShipped, renderAndMergeProject } from '../../generator/handlers/upgrade.handler.ts';

/**
 * The pipeline sets, beside the compiled module: `dist/templates/pipeline` once built and
 * installed (the build copies `src/templates` there), `src/templates/pipeline` when run from `src/`
 * (dev runner, tests).
 */
export function getPipelineTemplatesDir(): string {
  return resolve(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    '..',
    'templates',
    'pipeline',
  );
}

export default class Pipeline extends Command {
  // `oclif readme --multi` regenerates docs/pipeline.md from this text on every prepack: keep the
  // command's documentation here, never in the generated file.
  static override description = `Run it from the root of the project, on the branch that should receive the set. git must be on the PATH. It asks for the CI platform and the hosting platform (a prompt is skipped when only one option exists), then works like "catalyst add":

1. It reads aurora.lock.yaml and refuses to run without it, or when the lockfile records a CLI version other than the running one: run "catalyst upgrade" first, because rendering at another version would upgrade the whole project as a side effect. It also refuses when the lockfile locks by bare name a package the running CLI does not ship, and when the "${SCAFFOLD_BRANCH}" branch is missing.
2. It records the chosen set in aurora.lock.yaml as "pipeline: <ci-platform>/<hosting-platform>" (for example "pipeline: github/coolify"), renders the scaffold, the locked packages and the set's files into a temporary directory, and commits that rendering on "${SCAFFOLD_BRANCH}" without touching the working tree.
3. It runs "git merge --no-edit ${SCAFFOLD_BRANCH}" on the checked-out branch. The command never copies a file into the working tree: the merge does, and the merge commit is the record.

From then on "catalyst upgrade" and "catalyst add" render the declared set too, so a template fix reaches the project through the three-way merge: a file you never changed takes the new content, a file you changed keeps your edits and receives only the set's own delta. A lockfile without the field renders no pipeline file; the CLI never infers a set from the files in the project.

An existing file is merged, never overwritten, so the command has no overwrite flag. When you and the set change the same lines, the command exits non-zero, lists the conflicted files and leaves the merge in progress: resolve the markers, then "git add" and "git commit", or discard it with "git merge --abort".

To adopt a project that already holds the files: run "catalyst upgrade" first if its lockfile is behind, then this command once. "${SCAFFOLD_BRANCH}" has no base for those files yet, so git merges them as two additions of the same path: files identical to the set merge cleanly, files that differ conflict once. After that commit "${SCAFFOLD_BRANCH}" holds the base and every later upgrade is a true three-way merge. Push "${SCAFFOLD_BRANCH}" together with the merged branch.

To restore a pipeline file to its pristine rendering: git checkout ${SCAFFOLD_BRANCH} -- <path>
To undo a conflicted run: git merge --abort
To undo a completed run: git reset --hard ORIG_HEAD`;
  static override examples = ['<%= config.bin %> pipeline'];
  static override summary =
    `Install a deploy workflow and its supporting files through the "${SCAFFOLD_BRANCH}" branch (interactive).`;

  /** The install and codegen steps run after a clean merge; `undefined` runs the real ones. */
  protected postMergeSteps(): PostMergeSteps | undefined {
    return undefined;
  }

  public async run(): Promise<void> {
    await this.parse(Pipeline);

    const from = await this.selectFrom();
    const to = await this.selectTo(from);
    const set = `${from}/${to}`;

    if (!existsSync(resolve(getPipelineTemplatesDir(), from, to))) {
      this.error(`Template set not found: ${set}`);
    }

    const projectDir = process.cwd();
    const lockfile = readProjectLockfile(projectDir);

    if (!lockfile) {
      this.error(PROJECT_LOCKFILE_NOT_FOUND);
    }

    const cliVersion = this.config.version;

    if (lockfile.cliVersion !== cliVersion) {
      this.error(
        `${PROJECT_LOCKFILE_FILE} records catalyst-cli ${lockfile.cliVersion} but this is ${cliVersion}: run "catalyst upgrade" first. "catalyst pipeline" renders only at the version of the lockfile, so nothing was changed.`,
      );
    }

    const templatesDir = getBaseTemplatesDir();
    // The render is the whole package set: every source entry is fetched before the first git write.
    const fetched = fetchPackageSources(lockedSourceEntries(lockfile), cliVersion);

    try {
      const lockedNames = lockedPackageNames(lockfile);
      const catalog = loadPackageSet(templatesDir, [...fetched.rootByName.values()]).map((entry) => entry.manifest);

      assertLockedPackagesShipped(lockfile, catalog, cliVersion);

      const manifests = catalog.filter((manifest) => lockedNames.includes(manifest.name));

      const result = renderAndMergeProject({
        choices: { ...lockfileChoices(lockfile), pipeline: set },
        cliVersion,
        envPackages: [],
        locked: lockfile.packages,
        log: (message) => this.log(message),
        manifests,
        packageRoots: fetched.rootByName,
        postMergeSteps: this.postMergeSteps(),
        projectDir,
        templatesDir,
        tempPrefix: 'catalyst-pipeline-',
      });

      if (result.status === 'up-to-date') {
        this.log('Nothing changed: the project already holds this rendering.');
        return;
      }

      if (result.status === 'conflicts') {
        this.error(
          [
            'The pipeline merge stopped on conflicts in:',
            ...result.conflicts.map((path) => `  ${path}`),
            'Resolve them, then "git add" and "git commit", or run "git merge --abort".',
          ].join('\n'),
          { exit: 1 },
        );
      }

      this.log(
        `Pipeline set "${set}" merged into the current branch. Undo it with "git reset --hard ORIG_HEAD".`,
      );
    } finally {
      fetched.dispose();
    }
  }

  protected async selectFrom(): Promise<string> {
    const choices = readdirSync(getPipelineTemplatesDir(), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => ({ name: d.name, value: d.name }));

    if (choices.length === 1) return choices[0].value;

    return select({
      choices,
      message: 'From which CI/CD platform will you deploy?',
    });
  }

  protected async selectTo(from: string): Promise<string> {
    const fromDir = resolve(getPipelineTemplatesDir(), from);
    const choices = readdirSync(fromDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => ({ name: d.name, value: d.name }));

    if (choices.length === 1) return choices[0].value;

    return select({
      choices,
      message: 'To which hosting platform will it be deployed?',
    });
  }
}
