import { runCommand } from '@oclif/test';
import { expect } from 'chai';

describe('env decrypt', () => {
  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('env decrypt --help');
    expect(stdout).to.contain('Decrypt .env');
    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--env');
    expect(stdout).to.contain('--key-file');
  });

  it('errors when aurora.yaml does not exist', async () => {
    const { error } = await runCommand(
      'env decrypt --config /nonexistent/aurora.yaml',
    );
    expect(error?.message).to.contain('Config file not found');
  });
});
