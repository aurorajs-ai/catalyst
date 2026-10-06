import { Args, Command, Flags } from '@oclif/core';

import { newMonorepo } from '../../generator/handlers/monorepo.handler.js';
import { newNextSteps } from '../../generator/handlers/new-next-steps.js';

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
  ];

  static override flags = {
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
    this.log(newNextSteps(args.name));
  }
}
