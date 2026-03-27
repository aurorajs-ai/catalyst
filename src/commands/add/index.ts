import select from '@inquirer/select';
import { Args, Command, Flags } from '@oclif/core';
import ora from 'ora';

import {
  BACK_LITE_PACKAGES,
  BACK_PACKAGES,
  FRONT_PACKAGES,
  type PackageDefinition,
} from '../../generator/domain/config.js';
import {
  addBackLitePackage,
  addBackPackage,
} from '../../generator/handlers/back.handler.js';
import { addFrontPackage } from '../../generator/handlers/front.handler.js';

export default class Add extends Command {
  static override args = {
    scope: Args.string({
      description: 'Scope where the command will act.',
      options: ['backend', 'frontend', 'backend-lite'],
      required: true,
    }),
  };
  static override description = 'Add an Aurora package to an existing project.';
  static override examples = [
    '<%= config.bin %> add back',
    '<%= config.bin %> add front',
    '<%= config.bin %> add backend-lite',
    '<%= config.bin %> add back --force',
  ];
  static override flags = {
    force: Flags.boolean({
      char: 'f',
      default: false,
      description: 'Overwrite existing files.',
    }),
    verbose: Flags.boolean({
      char: 'v',
      default: false,
      description: 'Report all steps on screen.',
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Add);

    switch (args.scope) {
      case 'backend': {
        const packageFolder = await this.selectPackage(BACK_PACKAGES);
        const spinner = ora(`Installing ${packageFolder} package...`).start();
        await addBackPackage(packageFolder, flags);
        spinner.succeed(`Backend package "${packageFolder}" added.`);
        break;
      }

      case 'backend-lite': {
        const packageFolder = await this.selectPackage(BACK_LITE_PACKAGES);
        const spinner = ora(`Installing ${packageFolder} package...`).start();
        await addBackLitePackage(packageFolder, flags);
        spinner.succeed(`Backend-lite package "${packageFolder}" added.`);
        break;
      }

      case 'frontend': {
        const packageFolder = await this.selectPackage(FRONT_PACKAGES);
        const spinner = ora(`Installing ${packageFolder} package...`).start();
        await addFrontPackage(packageFolder, flags);
        spinner.succeed(`Frontend package "${packageFolder}" added.`);
        break;
      }
    }
  }

  private async selectPackage(packages: PackageDefinition[]): Promise<string> {
    return select({
      choices: packages.map((pkg) => ({
        name: pkg.name,
        value: pkg.packageFolder,
      })),
      message: 'Select a package to add:',
    });
  }
}
