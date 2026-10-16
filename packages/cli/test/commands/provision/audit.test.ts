import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { TcpProbe } from '../../../src/deploy/domain/port-probe.js';
import type { LoggerPort, Spinner } from '../../../src/deploy/ports/logger.port.js';
import type { PlatformAudit, PlatformPort } from '../../../src/deploy/ports/platform.port.js';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.js';

import ProvisionAudit from '../../../src/commands/provision/audit.js';
import { ProvisionService } from '../../../src/deploy/services/provision.service.js';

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

  function configWith(provider: string): string {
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
        '  prod: { back: {}, front: {} }',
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
          { logger: silentLogger, platform, remoteShell: unusedShell },
          { adminPasswordSet: false, tcpProbe: probe },
        );
      }
    }

    const config = await Config.load({ root: process.cwd() });
    await new TestAudit(['--config', configWith('coolify')], config).run();
  }

  it('shows help', async () => {
    const { stdout } = await runCommand('provision audit --help');

    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--env');
  });

  it('rejects provider plesk, saying that audit supports coolify', async () => {
    const { error } = await runCommand(['provision', 'audit', '--config', configWith('plesk')]);

    expect(error?.message).to.contain('audit supports coolify');
    expect(error?.message).to.contain('plesk');
  });

  it('stops with an explicit error when no provider is declared', async () => {
    const path = join(tempDir, 'no-provider.yaml');
    writeFileSync(
      path,
      [
        'project: { name: demo, repo: org/demo }',
        'server: { host: 203.0.113.10, plan: Default }',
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
