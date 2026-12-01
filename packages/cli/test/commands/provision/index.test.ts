import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { CoolifyServerTarget } from '../../../src/deploy/domain/deployment-resolver.js';
import type { BackupInputsIo, CoolifyInputsIo } from '../../../src/deploy/factories/adapter.factory.js';
import type { CiCdPort } from '../../../src/deploy/ports/cicd.port.js';
import type { LoggerPort, Spinner } from '../../../src/deploy/ports/logger.port.js';
import type { EnsureOptions, PlatformPort } from '../../../src/deploy/ports/platform.port.js';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.js';

import Provision from '../../../src/commands/provision/index.js';
import { deployKeyFromSeed } from '../../../src/deploy/domain/deploy-key.js';
import { type ProvisionRun, ProvisionService } from '../../../src/deploy/services/provision.service.js';
import { unusedBackups } from '../../deploy/fixtures/unused-backups.js';

const CREDENTIAL_ENV_VARS = ['IONOS_API_KEY'];

describe('provision', () => {
  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('provision --help');
    expect(stdout).to.contain('Provision Aurora project infrastructure');
    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--env');
    expect(stdout).to.contain('--full-upgrade');
    for (const removed of ['--ftp-password', '--db-password', '--plesk-ssh-user', '--skip-', '--target']) {
      expect(stdout).to.not.contain(removed);
    }

    expect(stdout).to.not.match(/plesk|ftp/i);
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
          `server: { host: 203.0.113.10, ssh: { user: root, private_key: ${keyPath} } }`,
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
              { backups: unusedBackups, logger: silentLogger, platform, remoteShell: unusedShell },
              { adminPasswordSet: false },
            ),
          };
        }

        protected override async prepareRun(
          _deployment: unknown,
          _logger: LoggerPort,
          fullUpgrade: boolean,
        ): Promise<ProvisionRun> {
          return {
            applications: {
              async ensureApplications() {
                return {
                  appliesAtNextDeployment: [],
                  appliesOnlyByPush: [],
                  changed: [],
                  resources: { backendUuid: 'backend1' },
                  urls: { backend: '', frontend: '' },
                };
              },
            },
            backups: unusedBackups,
            chooseDeployKeys: (_server, current) => current,
            fullUpgrade,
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
  });

  describe('coolify application layer: local inputs', () => {
    const quietSpinner: Spinner = { fail() {}, succeed() {}, warn() {} };
    const silentLogger: LoggerPort = {
      error() {},
      header() {},
      info() {},
      logError() {},
      logFilePath: '/dev/null',
      step: () => quietSpinner,
      success() {},
      warn() {},
    };
    let tempDir: string;

    beforeEach(() => {
      tempDir = mkdtempSync(join(tmpdir(), 'provision-inputs-'));
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function configWith(extra: { backups?: boolean; dns?: boolean; domain?: boolean } = {}): string {
      const keyPath = join(tempDir, 'project.pem');
      writeFileSync(keyPath, '-----BEGIN OPENSSH PRIVATE KEY-----\n', 'utf8');
      const path = join(tempDir, 'aurora.yaml');
      const target = (name: string) =>
        extra.domain ? `{ domain: ${name}.example.com${extra.dns ? ', dns_zone: example.com' : ''} }` : '{}';
      writeFileSync(
        path,
        [
          'project: { name: demo, repo: org/demo }',
          `server: { host: 203.0.113.10, ssh: { user: root, private_key: ${keyPath} } }`,
          'deployment:',
          '  provider: coolify',
          ...(extra.dns ? ['  dns: { provider: ionos }'] : []),
          '  host: { automatic_reboot: "04:00", docker_address_pool: 172.30.0.0/16 }',
          '  coolify: { version: "4.4.6", admin: { username: admin, email: ops@avvale.com } }',
          ...(extra.backups
            ? ['  backups: { destination: { type: s3, endpoint: "https://s3.example.com", bucket: copies, region: eu-west-1, path: demo } }']
            : []),
          'environments:',
          '  prod:',
          `    back: { database: { name: db, type: postgresql, user: u }, domain: ${extra.domain ? 'api.example.com' : 'null'}${extra.dns ? ', dns_zone: example.com' : ''} }`,
          `    front: ${target('app')}`,
          ...(extra.backups ? ['    backups: { schedule: daily, retention_days: 30 }'] : []),
          '',
        ].join('\n'),
        'utf8',
      );
      return path;
    }

    interface Spies {
      cicdCalls: string[];
      envReads: string[];
      platformCalls: string[];
      remoteCalls: string[];
    }

    /** Runs the real command; every remote-facing port records its calls. */
    async function provisionWith(options: {
      authFails?: boolean;
      backupEnv?: Record<string, string>;
      config: string;
      decrypted?: string;
      env?: Record<string, string>;
    }): Promise<{ error?: Error; spies: Spies }> {
      const spies: Spies = { cicdCalls: [], envReads: [], platformCalls: [], remoteCalls: [] };
      const platform: PlatformPort = {
        async auditPlatform() {
          throw new Error('provision must not audit');
        },
        async ensurePlatform() {
          spies.platformCalls.push('ensure');
          return { changed: [] };
        },
        async readDeployKeys() {
          spies.platformCalls.push('read keys');
          throw new Error('stop after the local inputs');
        },
      };
      const remoteShell: RemoteShellPort = {
        async run() {
          spies.remoteCalls.push('run');
          throw new Error('no remote call expected');
        },
        async upload() {
          spies.remoteCalls.push('upload');
        },
      };
      const cicd: CiCdPort = {
        async createRunnerRegistrationToken() {
          spies.cicdCalls.push('createRunnerRegistrationToken');
          return 'registration-token';
        },
        async deleteRunner() {
          spies.cicdCalls.push('deleteRunner');
        },
        async deleteVariables() {
          spies.cicdCalls.push('deleteVariables');
        },
        async findRunnerByName() {
          spies.cicdCalls.push('findRunnerByName');
          // eslint-disable-next-line unicorn/no-useless-undefined -- the port answers undefined when no runner matches
          return undefined;
        },
        async listSecretNames() {
          spies.cicdCalls.push('listSecretNames');
          return [];
        },
        async listVariables() {
          spies.cicdCalls.push('listVariables');
          return {};
        },
        async setSecrets() {
          spies.cicdCalls.push('setSecrets');
        },
        async setVariables() {
          spies.cicdCalls.push('setVariables');
        },
        async verifyAuth() {
          spies.cicdCalls.push('verifyAuth');
          if (options.authFails) {
            throw new Error('You are not authenticated in GitHub CLI. Run: gh auth login');
          }
        },
      };
      const env = new Proxy(options.env ?? {}, {
        get(target, property: string) {
          spies.envReads.push(property);
          return target[property];
        },
      });
      const io: CoolifyInputsIo = {
        decrypt: () => options.decrypted ?? 'APP_CORS_ORIGIN=https://app.example.com\n',
        env: env as NodeJS.ProcessEnv,
        generateDeployKey: (environment) => deployKeyFromSeed(Buffer.alloc(32, 1), environment),
        readOauth: () => ({ generated: false, privateKey: 'PRIV', publicKey: 'PUB' }),
        resolveKeyFile: () => '/keys/age.txt',
      };

      class TestProvision extends Provision {
        protected override backupInputsIo(): BackupInputsIo {
          return {
            env: new Proxy(options.backupEnv ?? {}, {
              get(target, property: string) {
                spies.envReads.push(property);
                return target[property];
              },
            }),
            readFile() {
              throw new Error('no file expected');
            },
          };
        }

        protected override createCicd(): CiCdPort {
          return cicd;
        }

        protected override createRemoteShell(): RemoteShellPort {
          return remoteShell;
        }

        protected override createService(): { logger: LoggerPort; service: ProvisionService } {
          return {
            logger: silentLogger,
            service: new ProvisionService(
              { backups: unusedBackups, logger: silentLogger, platform, remoteShell },
              { adminPasswordSet: false },
            ),
          };
        }

        protected override inputsIo(): CoolifyInputsIo {
          return io;
        }
      }

      try {
        const config = await Config.load({ root: process.cwd() });
        await new TestProvision(['--config', options.config], config).run();
      } catch (error) {
        return { error: error as Error, spies };
      }

      return { spies };
    }

    it('fails before any remote action when gh is not authenticated', async () => {
      const { error, spies } = await provisionWith({ authFails: true, config: configWith() });

      expect(error?.message).to.contain('gh auth login');
      expect(spies.platformCalls).to.deep.equal([]);
      expect(spies.remoteCalls).to.deep.equal([]);
    });

    it('fails with no adapter call when the decrypted file declares a key the CLI owns', async () => {
      const { error, spies } = await provisionWith({
        config: configWith(),
        decrypted: 'DATABASE_HOST=localhost\n',
      });

      expect(error?.message).to.contain('DATABASE_HOST');
      expect(error?.message).to.contain('.env.prod.enc');
      expect(spies.cicdCalls).to.deep.equal([]);
      expect(spies.platformCalls).to.deep.equal([]);
      expect(spies.remoteCalls).to.deep.equal([]);
    });

    it('case 1: fails naming IONOS_API_KEY before any remote action when it is missing', async () => {
      const { error, spies } = await provisionWith({
        config: configWith({ dns: true, domain: true }),
      });

      expect(error?.message).to.equal(
        'Missing environment variables: IONOS_API_KEY\nExport it in your shell before running provision.',
      );
      expect(error?.message).to.not.contain('.env');
      expect(spies.platformCalls).to.deep.equal([]);
      expect(spies.remoteCalls).to.deep.equal([]);
    });

    it('case 1: goes on to the server layer when IONOS_API_KEY is set', async () => {
      const { error, spies } = await provisionWith({
        config: configWith({ dns: true, domain: true }),
        env: { IONOS_API_KEY: 'ionos-key' },
      });

      expect(error?.message).to.contain('stop after the local inputs');
      expect(spies.platformCalls).to.deep.equal(['read keys']);
    });

    it('case 2 never reads IONOS_API_KEY', async () => {
      const { error, spies } = await provisionWith({
        config: configWith({ domain: true }),
        env: { IONOS_API_KEY: 'ionos-key' },
      });

      expect(error?.message).to.contain('stop after the local inputs');
      expect(spies.envReads).to.not.include('IONOS_API_KEY');
    });

    it('a DNS provider with no declared domain never reads IONOS_API_KEY', async () => {
      const { error, spies } = await provisionWith({
        config: configWith({ dns: true }),
        env: { IONOS_API_KEY: 'ionos-key' },
      });

      expect(error?.message).to.contain('stop after the local inputs');
      expect(spies.envReads).to.not.include('IONOS_API_KEY');
    });

    it('names the missing destination variable before any remote action, GitHub included', async () => {
      const { error, spies } = await provisionWith({ config: configWith({ backups: true }) });

      expect(error?.message).to.contain('CATALYST_BACKUP_S3_ACCESS_KEY');
      expect(error?.message).to.contain('CATALYST_BACKUP_S3_SECRET_KEY');
      expect(error?.message).to.contain('s3');
      expect(spies.cicdCalls).to.deep.equal([]);
      expect(spies.platformCalls).to.deep.equal([]);
      expect(spies.remoteCalls).to.deep.equal([]);
    });

    it('goes on to the server layer when the destination variables are set', async () => {
      const { error, spies } = await provisionWith({
        backupEnv: { CATALYST_BACKUP_S3_ACCESS_KEY: 'ak', CATALYST_BACKUP_S3_SECRET_KEY: 'sk' },
        config: configWith({ backups: true }),
      });

      expect(error?.message).to.contain('stop after the local inputs');
      expect(spies.platformCalls).to.deep.equal(['read keys']);
    });

    it('never reads a backup variable when no environment declares backups', async () => {
      const { error, spies } = await provisionWith({
        backupEnv: { CATALYST_BACKUP_S3_ACCESS_KEY: 'ak' },
        config: configWith(),
      });

      expect(error?.message).to.contain('stop after the local inputs');
      expect(spies.envReads.filter((name) => name.startsWith('CATALYST_BACKUP_'))).to.deep.equal([]);
    });

    it('reads the GitHub state of the repository before the first remote call', async () => {
      const { spies } = await provisionWith({ config: configWith() });

      expect(spies.cicdCalls).to.deep.equal(['verifyAuth', 'listSecretNames', 'listVariables']);
    });
  });

  it('rejects a flag that only the retired hosting path read', async () => {
    const { error } = await runCommand(['provision', '--ftp-password', 'x']);

    expect(error?.message).to.contain('Nonexistent flag');
  });

  describe('deployment provider', () => {
    let tempDir: string;
    const savedEnv: Record<string, string | undefined> = {};

    beforeEach(() => {
      tempDir = mkdtempSync(join(tmpdir(), 'provision-cmd-'));
      for (const name of CREDENTIAL_ENV_VARS) {
        savedEnv[name] = process.env[name];
        delete process.env[name];
      }
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
      for (const name of CREDENTIAL_ENV_VARS) {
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
          'server: { host: 203.0.113.10 }',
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
      expect(error?.message).to.not.contain('plesk');
      expect(error?.message).to.contain('coolify');
      expect(error?.message).to.not.contain('Missing environment variables');
    });

    it('rejects plesk as an unknown provider before any remote action', async () => {
      const { error } = await runCommand([
        'provision',
        '--config',
        configWith('deployment: { provider: plesk }'),
      ]);

      expect(error?.message).to.contain('deployment.provider');
      expect(error?.message).to.contain('(found "plesk")');
      expect(error?.message).to.contain('Accepted values: coolify.');
      expect(error?.message).to.not.contain('Plesk projects');
      expect(error?.message).to.not.contain('Missing environment variables');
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
