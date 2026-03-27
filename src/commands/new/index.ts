import { Args, Command, Flags } from '@oclif/core';

import { newMonorepo } from '../../generator/handlers/monorepo.handler.js';

export default class New extends Command {
  static override args = {
    name: Args.string({
      description: 'Name of the project to create.',
      required: true,
    }),
  };

  static override description = 'Create a new Aurora monorepo project.';

  static override examples = [
    '<%= config.bin %> new my-project',
    '<%= config.bin %> new my-project --force',
    '<%= config.bin %> new my-project -c lite',
  ];

  static override flags = {
    context: Flags.string({
      char: 'c',
      default: 'standard',
      description: 'Project context type.',
      options: ['standard', 'lite'],
    }),
    force: Flags.boolean({
      char: 'f',
      default: false,
      description: 'Overwrite existing directory.',
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(New);

    await newMonorepo(args.name, flags);
    this.log(`Project "${args.name}" created successfully.`);
  }
}
