import { Args, Command, Flags } from '@oclif/core';

import { SCAFFOLD_BRANCH } from '../../generator/domain/config.ts';
import { resolveMobileApplication } from '../../generator/handlers/mobile-scaffold.ts';
import { newMonorepo } from '../../generator/handlers/monorepo.handler.ts';
import { newNextSteps } from '../../generator/handlers/new-next-steps.ts';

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

The "${SCAFFOLD_BRANCH}" branch is the merge base of "catalyst add" and "catalyst upgrade", the only commands that write to it. It exists only in the clone that ran "catalyst new" until it is pushed with main: "git push origin main ${SCAFFOLD_BRANCH}". A fresh clone gets it with "git fetch origin ${SCAFFOLD_BRANCH}:${SCAFFOLD_BRANCH}".

With --mobile <application-id> the project also includes the mobile application: the "mobile/" workspace, its root scripts and workspace entries, and the catalyst-mobile skill, all in that commit. The identifier is the Android application id and the iOS bundle identifier, and --mobile-name is the name the device shows (the project folder name when absent). Both are recorded in aurora.lock.yaml, so "catalyst upgrade", "catalyst add" and "catalyst pipeline" keep the application up to date with the identity of the project. They are validated before anything is written.`;

  static override examples = [
    '<%= config.bin %> new my-project',
    '<%= config.bin %> new my-project --force',
    '<%= config.bin %> new my-project --mobile com.example.myproject --mobile-name "My Project"',
  ];

  static override flags = {
    force: Flags.boolean({
      char: 'f',
      default: false,
      description: 'Overwrite existing directory.',
    }),
    mobile: Flags.string({
      description:
        'Include the mobile application, with this application identifier (two or more dot-separated segments, for example com.aurora.orion).',
    }),
    'mobile-name': Flags.string({
      dependsOn: ['mobile'],
      description: 'Name the mobile application shows on the device. Default: the project folder name.',
    }),
  };

  static override summary = 'Create a new Aurora monorepo project.';

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(New);

    let mobile;

    try {
      mobile = resolveMobileApplication(args.name, flags.mobile, flags['mobile-name']);
    } catch (error) {
      this.error(`Invalid --mobile or --mobile-name: ${(error as Error).message}`);
    }

    await newMonorepo(args.name, { force: flags.force, ...(mobile === undefined ? {} : { mobile }) }, this.config.version);
    this.log(`Project "${args.name}" created successfully.`);
    this.log(newNextSteps(args.name, mobile !== undefined));
  }
}
