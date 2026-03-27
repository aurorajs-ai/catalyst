import { runCommand } from '@oclif/test';
import { expect } from 'chai';

describe('provision', () => {
  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('provision --help');
    expect(stdout).to.contain('Provision Aurora project infrastructure');
    expect(stdout).to.contain('--ftp-password');
    expect(stdout).to.contain('--db-password');
    expect(stdout).to.contain('--skip-dns');
    expect(stdout).to.contain('--skip-hosting');
    expect(stdout).to.contain('--skip-cicd');
    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--plesk-ssh-user');
    expect(stdout).to.contain('--env');
    expect(stdout).to.contain('--target');
  });

  it('does not require --ftp-password globally (can be per-env)', async () => {
    const { stdout } = await runCommand('provision --help');
    expect(stdout).not.to.contain('(required)');
  });
});
