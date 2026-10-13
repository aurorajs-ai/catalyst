import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLESK_ENV_VARS = ['IONOS_API_KEY', 'PLESK_API_KEY', 'PLESK_HOST'];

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

  describe('deployment provider', () => {
    let tempDir: string;
    const savedEnv: Record<string, string | undefined> = {};

    beforeEach(() => {
      tempDir = mkdtempSync(join(tmpdir(), 'provision-cmd-'));
      for (const name of PLESK_ENV_VARS) {
        savedEnv[name] = process.env[name];
        delete process.env[name];
      }
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
      for (const name of PLESK_ENV_VARS) {
        if (savedEnv[name] === undefined) {
          delete process.env[name];
        } else {
          process.env[name] = savedEnv[name];
        }
      }
    });

    function configWith(deployment: string): string {
      const path = join(tempDir, 'aurora.yaml');
      writeFileSync(
        path,
        [
          'project: { name: demo, repo: org/demo }',
          'server: { host: 203.0.113.10, plan: Default }',
          deployment,
          'environments:',
          '  prod:',
          '    back: { dns_zone: demo.com, domain: api.demo.com }',
          '',
        ].join('\n'),
        'utf8',
      );
      return path;
    }

    it('stops with an explicit error when no provider is declared, before reading any credential', async () => {
      const { error } = await runCommand(['provision', '--config', configWith('')]);

      expect(error?.message).to.contain('deployment.provider');
      expect(error?.message).to.contain('plesk');
      expect(error?.message).to.contain('coolify');
      expect(error?.message).to.not.contain('Missing environment variables');
    });

    it('takes the existing Plesk path when the provider is plesk', async () => {
      const { error } = await runCommand([
        'provision',
        '--config',
        configWith('deployment: { provider: plesk }'),
        '--ftp-password',
        'x',
      ]);

      expect(error?.message).to.contain('Missing environment variables');
      expect(error?.message).to.contain('IONOS_API_KEY');
    });

    it('rejects an unknown provider', async () => {
      const { error } = await runCommand([
        'provision',
        '--config',
        configWith('deployment: { provider: aws }'),
      ]);

      expect(error?.message).to.contain('deployment.provider');
      expect(error?.message).to.contain('aws');
    });

    it('reports every missing Coolify declaration instead of reading credentials', async () => {
      const { error } = await runCommand([
        'provision',
        '--config',
        configWith('deployment: { provider: coolify }'),
      ]);

      expect(error?.message).to.contain('deployment.coolify.version');
      expect(error?.message).to.contain('deployment.host.docker_address_pool');
    });
  });
});
