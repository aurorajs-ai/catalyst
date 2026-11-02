import { Args, Command, Flags } from '@oclif/core';

import { SCAFFOLD_BRANCH } from '../../generator/domain/config.js';
import { newMonorepo } from '../../generator/handlers/monorepo.handler.js';
import { newNextSteps } from '../../generator/handlers/new-next-steps.js';

export default class New extends Command {
  static override args = {
    name: Args.string({
      description: 'Name of the project to create.',
      required: true,
    }),
  };

  // `oclif readme --multi` regenerates docs/new.md from this text on every prepack: keep the
  // command's documentation here, never in the generated file.
  static override description = `It initializes a git repository in the project directory and commits exactly the files its scaffold copy produces, before the install and the code generation run, on a branch named "${SCAFFOLD_BRANCH}". It then creates main at that commit and leaves main checked out. pnpm-lock.yaml, backend/.env, the OAuth key pair in backend/.keys (the one "catalyst keys" writes) and the GraphQL codegen output are created afterwards, so they are not part of that commit. git must be on the PATH.

The "${SCAFFOLD_BRANCH}" branch is the merge base of "catalyst add" and "catalyst upgrade", the only commands that write to it. It exists only in the clone that ran "catalyst new" until it is pushed with main: "git push origin main ${SCAFFOLD_BRANCH}". A fresh clone gets it with "git fetch origin ${SCAFFOLD_BRANCH}:${SCAFFOLD_BRANCH}".`;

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

  static override summary = 'Create a new Aurora monorepo project.';

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(New);

    await newMonorepo(args.name, flags, this.config.version);
    this.log(`Project "${args.name}" created successfully.`);
    this.log(newNextSteps(args.name));
  }
}
