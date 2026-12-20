import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { TcpProbe } from '../../../src/deploy/domain/port-probe.ts';
import type { BackupCopy, BackupPort } from '../../../src/deploy/ports/backup.port.ts';
import type { LoggerPort, Spinner } from '../../../src/deploy/ports/logger.port.ts';
import type { PlatformAudit, PlatformPort } from '../../../src/deploy/ports/platform.port.ts';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.ts';

import ProvisionAudit from '../../../src/commands/provision/audit.ts';
import { ProvisionService } from '../../../src/deploy/services/provision.service.ts';
import { unusedBackups } from '../../deploy/fixtures/unused-backups.ts';

const OPENSSH_KEY_HEAD = '-----BEGIN OPENSSH PRIVATE KEY-----\n';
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
    throw new Error('The audit must not open a connection of its own');
  },
  async upload() {
    throw new Error('The audit must not upload');
  },
};

describe('provision audit', () => {
  let tempDir: string;
  let keyPath: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'provision-audit-'));
    keyPath = join(tempDir, 'project.pem');
    writeFileSync(keyPath, OPENSSH_KEY_HEAD, 'utf8');
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  function configWith(provider: string, backups = false): string {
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
        ...(backups
          ? ['  backups: { destination: { type: s3, endpoint: "https://s3.example.com", bucket: copies, region: eu-west-1, path: demo } }']
          : []),
        'environments:',
        backups ? '  prod: { back: {}, backups: { schedule: daily, retention_days: 30 }, front: {} }' : '  prod: { back: {}, front: {} }',
        '',
      ].join('\n'),
      'utf8',
    );
    return path;
  }

  /** Runs the real command with a service whose platform and probe are fixed. */
  async function audit(options: {
    audit: () => Promise<PlatformAudit>;
    open: number[];
  }): Promise<void> {
    const platform: PlatformPort = {
      auditPlatform: options.audit,
      async ensurePlatform() {
        throw new Error('The audit must not provision');
      },
      async readDeployKeys() {
        return [];
      },
    };
    const probe: TcpProbe = async (_host, port) => options.open.includes(port);

    class TestAudit extends ProvisionAudit {
      protected override createService(): ProvisionService {
        return new ProvisionService(
          { backups: unusedBackups, logger: silentLogger, platform, remoteShell: unusedShell },
          { adminPasswordSet: false, tcpProbe: probe },
        );
      }
    }

    const config = await Config.load({ root: process.cwd() });
    await new TestAudit(['--config', configWith('coolify')], config).run();
  }

  /** Runs the real command with a fake backup port and a platform that records the audit options. */
    async function auditWithBackups(last?: BackupCopy): Promise<{ infos: string[]; options: unknown[] }> {
      const infos: string[] = [];
      const options: unknown[] = [];
      const logger: LoggerPort = { ...silentLogger, info: (message) => infos.push(message) };
      const platform: PlatformPort = {
        async auditPlatform(_target, auditOptions) {
          options.push(auditOptions);
          return { drifted: [] };
        },
        async ensurePlatform() {
          throw new Error('The audit must not provision');
        },
        async readDeployKeys() {
          return [];
        },
      };
      const backups: BackupPort = { ...unusedBackups, lastSuccess: async () => last };

      class TestAudit extends ProvisionAudit {
        protected override createService(): ProvisionService {
          return new ProvisionService(
            { backups, logger, platform, remoteShell: unusedShell },
            { adminPasswordSet: false, tcpProbe: async (_host, port) => port === 22 },
          );
        }
      }

      const config = await Config.load({ root: process.cwd() });
      await new TestAudit(['--config', configWith('coolify', true)], config).run();

      return { infos, options };
    }

  describe('backups', () => {
    it('reports the last successful copy of an environment that declares backups', async () => {
      const { infos } = await auditWithBackups({ date: new Date('2026-10-17T03:01:12Z'), id: 'abcdefghjk' });

      expect(infos.join('\n')).to.contain('2026-10-17T03:01:12.000Z');
      expect(infos.join('\n')).to.contain('abcdefghjk');
    });

    it('says there is no successful copy yet, and still exits zero', async () => {
      const { infos } = await auditWithBackups();

      expect(infos.join('\n')).to.contain('no successful copy yet');
    });

    it('passes the declared destination to the platform audit', async () => {
      const { options } = await auditWithBackups();

      expect(options[0]).to.deep.include({ backupDestination: { bucket: 'copies', encryption: false, endpoint: 'https://s3.example.com', path: 'demo', region: 'eu-west-1', type: 's3' } });
    });
  });

  it('shows help', async () => {
    const { stdout } = await runCommand('provision audit --help');

    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--env');
  });

  it('rejects provider plesk as an unknown provider, naming coolify', async () => {
    const { error } = await runCommand(['provision', 'audit', '--config', configWith('plesk')]);

    expect(error?.message).to.contain('deployment.provider');
    expect(error?.message).to.contain('(found "plesk")');
    expect(error?.message).to.contain('Accepted values: coolify.');
    expect(error?.message).to.not.contain('audit supports coolify');
  });

  it('stops with an explicit error when no provider is declared', async () => {
    const path = join(tempDir, 'no-provider.yaml');
    writeFileSync(
      path,
      [
        'project: { name: demo, repo: org/demo }',
        'server: { host: 203.0.113.10 }',
        'environments:',
        '  prod: {}',
        '',
      ].join('\n'),
      'utf8',
    );

    const { error } = await runCommand(['provision', 'audit', '--config', path]);

    expect(error?.message).to.contain('deployment.provider');
  });

  it('exits zero when there is no drift and the ports are as expected', async () => {
    await audit({ audit: async () => ({ drifted: [] }), open: [22] });
  });

  it('fails when the playbook reports drift', async () => {
    let message = '';
    try {
      await audit({
        audit: async () => ({
          drifted: [{ area: 'ssh', description: 'Write the SSH hardening drop-in' }],
        }),
        open: [22],
      });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.contain('drift');
  });

  it('fails when a dashboard port is open', async () => {
    let message = '';
    try {
      await audit({ audit: async () => ({ drifted: [] }), open: [22, 8000] });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.contain('port');
  });

  it('fails with the audit error, naming the cause, when the Ansible environment is missing', async () => {
    let message = '';
    try {
      await audit({
        async audit() {
          throw new Error('Run "catalyst provision" first.');
        },
        open: [22],
      });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.contain('203.0.113.10');
    expect(message).to.contain('catalyst provision');
  });
});
