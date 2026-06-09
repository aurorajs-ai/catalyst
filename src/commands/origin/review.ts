import { Command } from '@oclif/core';

import { discoverOrigins } from '../../origin/domain/origin-file.js';
import {
  createDefaultReviewSessionIo,
  runReviewSession,
} from '../../origin/interactive/review-session.js';

export default class OriginReview extends Command {
  static override description =
    'Interactive walk-through of pending `.origin` files (inquirer + VS Code diff).';
  static override examples = ['<%= config.bin %> origin review'];

  public async run(): Promise<void> {
    const entries = discoverOrigins();

    if (entries.length === 0) {
      this.log('No origin files to review.');
      return;
    }

    await runReviewSession(
      entries,
      createDefaultReviewSessionIo((message) => {
        this.log(message);
      }),
    );
  }
}
