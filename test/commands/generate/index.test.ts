import { runCommand } from '@oclif/test';
import { expect } from 'chai';

// The end-of-run review-mode behaviour is verified at two levels:
//   - resolveReviewMode precedence (flags vs TTY): test/origin/interactive/review-mode.test.ts
//   - the interactive walk-through itself:          test/origin/interactive/review-session.test.ts
// Driving the *full* generate pipeline (real schema + user-modified files to
// actually emit `.origin`) through runCommand is an integration concern, not a
// unit test; per design Decision 5 the skip/interactive branches are asserted
// via those pure units. Here we cover the oclif flag wiring, which is what the
// command file owns.

describe('generate (review flags)', () => {
  it('registers --review and --no-review in help', async () => {
    const { stdout } = await runCommand('generate --help');
    expect(stdout).to.contain('--review');
    expect(stdout).to.contain('--no-review');
  });

  it('rejects --review and --no-review together (mutually exclusive)', async () => {
    const { error } = await runCommand(
      'generate back module --name=iam/account --review --no-review',
    );
    expect(error).to.not.equal(undefined);
    expect(error?.message).to.contain('no-review');
  });
});
