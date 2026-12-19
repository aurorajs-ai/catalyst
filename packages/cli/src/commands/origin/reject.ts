import { Args, Command, Flags } from '@oclif/core';
import chalk from 'chalk';

import { rejectOrigin } from '../../origin/domain/actions.ts';
import { discoverOrigins } from '../../origin/domain/origin-file.ts';

export default class OriginReject extends Command {
  static override args = {
    pathspec: Args.string({
      description:
        'Optional file or directory. Defaults to recursive cwd scan.',
      required: false,
    }),
  };
  static override description =
    'Reject the codegen proposal: delete `.origin` and keep the current file as-is.';
  static override examples = [
    '<%= config.bin %> origin reject',
    '<%= config.bin %> origin reject backend/foo.ts',
    '<%= config.bin %> origin reject backend/iam/',
    '<%= config.bin %> origin reject --json',
  ];
  static override flags = {
    json: Flags.boolean({
      default: false,
      description: 'Emit machine-readable JSON instead of human text.',
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(OriginReject);

    const origins = discoverOrigins(args.pathspec);

    if (origins.length === 0 && args.pathspec) {
      const results = [rejectOrigin(args.pathspec)];
      this.emit(results, flags.json);
      return;
    }

    const results = origins.map((entry) => rejectOrigin(entry.current));
    this.emit(results, flags.json);
  }

  private emit(
    results: ReturnType<typeof rejectOrigin>[],
    asJson: boolean,
  ): void {
    if (asJson) {
      this.log(JSON.stringify({ count: results.length, results }, null, 2));
      return;
    }

    if (results.length === 0) {
      this.log('No origin files to reject.');
      return;
    }

    for (const r of results) {
      if (r.status === 'applied') {
        this.log(`${chalk.yellow('[REJECTED]')} ${r.path}`);
      } else {
        this.log(
          `${chalk.dim('[NOOP]')} ${r.path} — ${r.reason ?? 'no change'}`,
        );
      }
    }
  }
}
