import { runCommand } from '@oclif/test';
import { expect } from 'chai';

describe('deploy', () => {
  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('deploy --help');
    expect(stdout).to.contain('Trigger deploy');
    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--dry-run');
    expect(stdout).to.contain('--env');
  });

  it('does not have --target or --force flags', async () => {
    const { stdout } = await runCommand('deploy --help');
    expect(stdout).to.not.contain('--target');
    expect(stdout).to.not.contain('--force');
  });

  it('errors when aurora.yaml does not exist', async () => {
    const { error } = await runCommand(
      'deploy --config /nonexistent/aurora.yaml',
    );
    expect(error?.message).to.contain('Config file not found');
  });
});
