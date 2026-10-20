import { Command, Flags } from '@oclif/core';

import { SCAFFOLD_BRANCH } from '../../generator/domain/config.js';
import { getBaseTemplatesDir } from '../../generator/engine/template-engine.js';
import { upgradeScaffold } from '../../generator/handlers/upgrade.handler.js';

export default class Upgrade extends Command {
  static override description = `Merge the current scaffold into an installed project through its "${SCAFFOLD_BRANCH}" branch.`;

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
