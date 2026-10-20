import { Command, Flags } from '@oclif/core';

import { SCAFFOLD_BRANCH } from '../../generator/domain/config.js';
import { getBaseTemplatesDir } from '../../generator/engine/template-engine.js';
import { upgradeScaffold } from '../../generator/handlers/upgrade.handler.js';

export default class Upgrade extends Command {
  // `oclif readme --multi` regenerates docs/upgrade.md from this text on every prepack: keep the
  // command's documentation here, never in the generated file.
  static override description = `Run it from the root of the project, on the branch that should receive the upgrade. git must be on the PATH.

1. It renders the scaffold of the running CLI into a temporary directory, with the same copy "catalyst new" performs. The install, the backend/.env copy and the GraphQL codegen are not part of that copy, so pnpm-lock.yaml, backend/.env and backend/src/@api/graphql.ts never enter the rendering.
2. It commits that rendering on "${SCAFFOLD_BRANCH}" as a child of its tip, without switching branches or touching the working tree. When the rendering equals the tip it creates no commit, and it reports the scaffold as up to date only when the tip is already contained in the checked-out branch; otherwise it runs the merge again.
3. It runs "git merge --no-edit ${SCAFFOLD_BRANCH}" on the checked-out branch.

Git's three-way merge resolves ownership. A file the project never changed (for example under backend/src/@aurora/) takes the new scaffold's content. A file the project changed (wiring, custom module declarations, aurora.yaml) keeps its changes and receives only the scaffold's own delta. A file the scaffold removed and the project never changed is deleted.

When the project and the scaffold change the same lines, the command exits non-zero, lists the conflicted files and leaves the merge in progress. Resolve the markers, then "git add" and "git commit", or discard the upgrade with "git merge --abort"; the next run merges the same scaffold again.

The "${SCAFFOLD_BRANCH}" branch must exist: "catalyst new" creates it. It lives in the clone that ran "catalyst new" until it is pushed: after each upgrade, "git push origin ${SCAFFOLD_BRANCH}" together with the merged branch, and a fresh clone gets it with "git fetch origin ${SCAFFOLD_BRANCH}:${SCAFFOLD_BRANCH}". Packages installed with "catalyst add" and the framework npm packages are not part of the scaffold; they update with "catalyst add <package> --force" and through npm.`;

  static override examples = [
    '<%= config.bin %> upgrade',
    '<%= config.bin %> upgrade --verbose',
  ];

  static override flags = {
    verbose: Flags.boolean({
      char: 'v',
      default: false,
      description: 'Report all steps on screen.',
    }),
  };

  static override summary = `Merge the current scaffold into an installed project through its "${SCAFFOLD_BRANCH}" branch.`;

  public async run(): Promise<void> {
    const { flags } = await this.parse(Upgrade);

    if (flags.verbose) {
      this.log(`Rendering the scaffold of catalyst-cli ${this.config.version}...`);
    }

    const result = upgradeScaffold(
      process.cwd(),
      getBaseTemplatesDir(),
      this.config.version,
    );

    if (result.status === 'up-to-date') {
      this.log('The scaffold is already up to date.');
      return;
    }

    if (result.status === 'conflicts') {
      this.error(
        [
          `The scaffold merge stopped on conflicts in:`,
          ...result.conflicts.map((path) => `  ${path}`),
          'Resolve them, then "git add" and "git commit", or run "git merge --abort".',
        ].join('\n'),
        { exit: 1 },
      );
    }

    this.log(`Scaffold of catalyst-cli ${this.config.version} merged into the current branch.`);
  }
}
