import select from '@inquirer/select';
import { Args, Command, Flags } from '@oclif/core';

import type { PackageManifest } from '../../generator/domain/package-manifest.ts';
import type { PostMergeSteps } from '../../generator/handlers/post-merge.handler.ts';

import { SCAFFOLD_BRANCH } from '../../generator/domain/config.ts';
import { loadTemplatePackageManifests } from '../../generator/domain/package-manifest-loader.ts';
import { getBaseTemplatesDir } from '../../generator/engine/template-engine.ts';
import { installPackage } from '../../generator/handlers/install-package.handler.ts';

export default class Add extends Command {
  static override args = {
    package: Args.string({
      description:
        'Package to add. Omit it to pick one from a list. Each package installs every half it declares (backend, frontend) and the packages it requires.',
      required: false,
    }),
  };
  // `oclif readme --multi` regenerates docs/add.md from this text on every prepack: keep the
  // command's documentation here, never in the generated file.
  static override description = `Run it from the root of the project, on the branch that should receive the package. git must be on the PATH.

1. It reads the installed packages from aurora.lock.yaml and refuses to run without it. It resolves the requirements of the requested package against them and prints the plan (the requested package and each package added as a requirement); it asks nothing.
2. It renders the scaffold plus the whole resulting package set into a temporary directory, with the composition files generated from the package manifests.
3. It commits that rendering on "${SCAFFOLD_BRANCH}" as a child of its tip, without switching branches or touching the working tree, and runs "git merge --no-edit ${SCAFFOLD_BRANCH}" on the checked-out branch.
4. After a merge without conflict it installs the dependencies, appends to backend/.env the keys with a declared value that it lacks, regenerates the GraphQL types and the business-rules index, and prints what is left to do: "pnpm db:generate --name <package>" for each package whose backend changed, the required keys still missing and the tools SQL scripts to run. It never generates or applies a schema migration.

With --from <url> the package is not one the CLI ships: the CLI clones <url> at the tag equal to the version recorded in the lockfile (the repository must hold exactly that package, tagged with the CLI version), validates it together with the packages the CLI ships and the other source entries, renders and merges it as above, and records it in aurora.lock.yaml as { name, source }. The package argument is then required, the name must not be one the CLI ships, and a failed fetch stops the command before anything is written. git uses your own credentials. "catalyst add" and "catalyst upgrade" fetch every source entry of the lockfile the same way, at the CLI version they render with.

A package already installed is not rendered again: adding it is a no-op. It refuses to run when the CLI version differs from the one recorded in the lockfile: run "catalyst upgrade" first.

Installed files are never overwritten: git's three-way merge keeps your changes and adds the package's own delta. When you and a rendering change the same lines, the command exits non-zero, lists the conflicted files, names the post-merge steps without running them, with the backend/.env keys of the added packages (valued keys with their value, required keys to set), and leaves the merge in progress. Resolve the markers, then "git add" and "git commit" and run those steps, or discard the add with "git merge --abort".

A post-merge step that fails (for example the install without network) stops the command with a non-zero exit after the merge commit: it names the failed step and the ones not run, and prints the pending backend/.env keys, because a rerun finds the package already installed.

To restore a package file to its pristine rendering: git checkout ${SCAFFOLD_BRANCH} -- <path>
To undo a conflicted add: git merge --abort
To undo a completed add: git reset --hard ORIG_HEAD`;
  static override examples = [
    '<%= config.bin %> add tools',
    '<%= config.bin %> add identity',
    '<%= config.bin %> add',
    '<%= config.bin %> add my-solution --from <git-repository-url>',
  ];
  static override flags = {
    from: Flags.string({
      description:
        'Git URL of the repository that holds the package. Requires the package argument; the repository is fetched at the tag equal to the lockfile cliVersion.',
    }),
    verbose: Flags.boolean({
      char: 'v',
      default: false,
      description: 'Report all steps on screen.',
    }),
  };
  static override summary = `Add an Aurora package to an existing project through its "${SCAFFOLD_BRANCH}" branch.`;

  /** The install and codegen steps run after a clean merge; `undefined` runs the real ones. */
  protected postMergeSteps(): PostMergeSteps | undefined {
    return undefined;
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Add);
    const templatesDir = getBaseTemplatesDir();

    if (flags.from !== undefined && args.package === undefined) {
      this.error('--from needs the package argument: catalyst add <package> --from <url>.', { exit: 2 });
    }

    const requested =
      args.package ??
      (await this.selectPackage(loadTemplatePackageManifests(templatesDir)));

    if (flags.verbose) {
      this.log(`Rendering "${requested}" with catalyst-cli ${this.config.version}...`);
    }

    const result = installPackage({
      cliVersion: this.config.version,
      from: flags.from,
      log: (message) => this.log(message),
      postMergeSteps: this.postMergeSteps(),
      projectDir: process.cwd(),
      requested,
      templatesDir,
    });

    if (result.status === 'up-to-date') {
      this.log('Nothing changed: the project already holds this rendering.');
      return;
    }

    if (result.status === 'conflicts') {
      this.error(
        [
          'The package merge stopped on conflicts in:',
          ...result.conflicts.map((path) => `  ${path}`),
          'Resolve them, then "git add" and "git commit", or run "git merge --abort".',
        ].join('\n'),
        { exit: 1 },
      );
    }

    this.log(
      `Package "${requested}" merged into the current branch. Undo it with "git reset --hard ORIG_HEAD".`,
    );
  }

  protected async selectPackage(
    catalog: readonly PackageManifest[],
  ): Promise<string> {
    return select({
      choices: catalog.map((manifest) => ({
        name: manifest.label,
        value: manifest.name,
      })),
      message: 'Select a package to add:',
    });
  }
}
