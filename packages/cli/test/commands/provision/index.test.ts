import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { CoolifyServerTarget } from '../../../src/deploy/domain/deployment-resolver.js';
import type { LoggerPort, Spinner } from '../../../src/deploy/ports/logger.port.js';
import type { EnsureOptions, PlatformPort } from '../../../src/deploy/ports/platform.port.js';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.js';

import Provision from '../../../src/commands/provision/index.js';
import { ProvisionService } from '../../../src/deploy/services/provision.service.js';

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

  it('documents --full-upgrade with its Docker restart warning', async () => {
    const { stdout } = await runCommand('provision --help');

    expect(stdout).to.contain('--full-upgrade');
    expect(stdout).to.match(/Docker[\s\S]*restart/i);
  });

  describe('--full-upgrade', () => {
    const silentSpinner: Spinner = { fail() {}, succeed() {}, warn() {} };
    const silentLogger: LoggerPort = {
      error() {},
      header() {},
      info() {},
      logError() {},
      logFilePath: '/dev/null',
      step: () => silentSpinner,
      success() {},
      warn() {},
    };
    const unusedShell: RemoteShellPort = {
      async run() {
        throw new Error('unused');
      },
      async upload() {
        throw new Error('unused');
      },
    };

    let tempDir: string;

    beforeEach(() => {
      tempDir = mkdtempSync(join(tmpdir(), 'provision-full-upgrade-'));
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function configWith(provider: string): string {
      const keyPath = join(tempDir, 'project.pem');
      writeFileSync(keyPath, '-----BEGIN OPENSSH PRIVATE KEY-----\n', 'utf8');
      const path = join(tempDir, 'aurora.yaml');
      writeFileSync(
        path,
        [
          'project: { name: demo, repo: org/demo }',
          `server: { host: 203.0.113.10, plan: Default, ssh: { user: root, private_key: ${keyPath} } }`,
          'deployment:',
          `  provider: ${provider}`,
          '  host: { automatic_reboot: "04:00", docker_address_pool: 172.30.0.0/16 }',
          '  coolify: { version: "4.4.6", admin: { username: admin, email: ops@avvale.com } }',
          'environments:',
          '  prod: { back: { domain: api.demo.com }, front: { domain: app.demo.com } }',
          '',
        ].join('\n'),
        'utf8',
      );
      return path;
    }

    /** Runs the real command with a platform that records the options of each ensure. */
    async function provisionWith(args: string[]): Promise<Array<EnsureOptions | undefined>> {
      const received: Array<EnsureOptions | undefined> = [];
      const platform: PlatformPort = {
        async auditPlatform() {
          throw new Error('provision must not audit');
        },
        async ensurePlatform(_target: CoolifyServerTarget, options?: EnsureOptions) {
          received.push(options);
          return { changed: [] };
        },
        async readDeployKeys() {
          return [];
        },
      };

      class TestProvision extends Provision {
        protected override createService(): { logger: LoggerPort; service: ProvisionService } {
          return {
            logger: silentLogger,
            service: new ProvisionService(
              { logger: silentLogger, platform, remoteShell: unusedShell },
              { adminPasswordSet: false },
            ),
          };
        }
      }

      const config = await Config.load({ root: process.cwd() });
      await new TestProvision(['--config', configWith('coolify'), ...args], config).run();
      return received;
    }

    it('applies only the security updates by default', async () => {
      const received = await provisionWith([]);

      expect(received).to.deep.equal([{ deployKeys: [], fullUpgrade: false }]);
    });

    it('asks for the full upgrade when the flag is set', async () => {
      const received = await provisionWith(['--full-upgrade']);

      expect(received).to.deep.equal([{ deployKeys: [], fullUpgrade: true }]);
    });

    it('is rejected for a provider that is not coolify', async () => {
      const { error } = await runCommand([
        'provision',
        '--config',
        configWith('plesk'),
        '--full-upgrade',
      ]);

      expect(error?.message).to.contain('--full-upgrade');
      expect(error?.message).to.contain('coolify');
    });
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
