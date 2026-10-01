import select from '@inquirer/select';
import { Args, Command, Flags } from '@oclif/core';
import ora from 'ora';

import { type PackageDefinition, PACKAGES } from '../../generator/domain/config.js';
import { addPackage } from '../../generator/handlers/add-package.handler.js';

export default class Add extends Command {
  static override args = {
    package: Args.string({
      description:
        'Package to add. Omit it to pick one from a list. Each package installs every half it declares (backend, frontend).',
      options: PACKAGES.map((pkg) => pkg.packageFolder),
      required: false,
    }),
  };
  static override description = 'Add an Aurora package to an existing project.';
  static override examples = [
    '<%= config.bin %> add tools',
    '<%= config.bin %> add identity',
    '<%= config.bin %> add identity --force',
    '<%= config.bin %> add',
  ];
  static override flags = {
    force: Flags.boolean({
      char: 'f',
      default: false,
      description:
        'Overwrite files that already exist (default: skip existing files).',
    }),
    verbose: Flags.boolean({
      char: 'v',
      default: false,
      description: 'Report all steps on screen.',
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Add);

    const definition = args.package
      ? PACKAGES.find((p) => p.packageFolder === args.package)!
      : await this.selectPackageDefinition(PACKAGES);

    const spinner = ora(`Installing ${definition.name} package...`).start();
    try {
      const postInstallMessage = await addPackage(definition, flags);
      spinner.succeed(`Package "${definition.name}" added.`);
      if (postInstallMessage) this.log(postInstallMessage);
    } catch (error) {
      spinner.fail(
        `Failed to install package "${definition.name}": ${(error as Error).message}`,
      );
      throw error;
    }
  }

  protected async selectPackageDefinition(
    packages: readonly PackageDefinition[],
  ): Promise<PackageDefinition> {
    const packageFolder = await select({
      choices: packages.map((pkg) => ({
        name: pkg.name,
        value: pkg.packageFolder,
      })),
      message: 'Select a package to add:',
    });
    return packages.find((p) => p.packageFolder === packageFolder)!;
  }
}
