/* eslint-disable camelcase -- Ansible variable names are snake_case */
import { expect } from 'chai';

import type { BackupDestination } from '../../src/deploy/domain/backup-declaration.ts';
import type { CoolifyEnvironmentTarget, CoolifyServerTarget } from '../../src/deploy/domain/deployment-resolver.ts';
import type { CiCdPort } from '../../src/deploy/ports/cicd.port.ts';
import type { LoggerPort, Spinner } from '../../src/deploy/ports/logger.port.ts';
import type {
  RemoteRunOptions,
  RemoteRunResult,
  RemoteShellPort,
  RemoteUploadOptions,
} from '../../src/deploy/ports/remote-shell.port.ts';

import { CoolifyPlatformAdapter } from '../../src/deploy/adapters/coolify-platform.adapter.ts';
import {
  PREFLIGHT_PROBE_SCRIPT,
  ROOT_USER_PROBE_SCRIPT,
} from '../../src/deploy/domain/preflight.ts';

function environment(
  name: string,
  backups?: CoolifyEnvironmentTarget['backups'],
  runner = false,
): CoolifyEnvironmentTarget {
  return {
    back: { dir: 'backend', dotEnvEnc: `.env.${name}.enc`, image: 'ghcr.io/o/p/backend', redis: false },
    ...(backups && { backups }),
    front: { envConfiguration: name, image: 'ghcr.io/o/p/frontend' },
    name,
    project: { name: 'alpha', repo: 'o/p' },
    runner,
    server: { host: '203.0.113.10', port: 22, privateKeyPath: '/k', user: 'root' },
    source: 'main',
  };
}

function varsOf(shell: FakeRemoteShell): Record<string, unknown> {
  const { argv } = shell.callOf('playbook');

  return JSON.parse(argv[argv.indexOf('-e') + 1]) as Record<string, unknown>;
}


const TARGET: CoolifyServerTarget = {
  admin: { email: 'ops@aurora.com', username: 'admin' },
  automaticReboot: '04:00',
  coolifyVersion: '4.4.6',
  dockerAddressPool: '172.30.0.0/16',
  environments: [],
  host: '203.0.113.10',
  port: 22,
  privateKeyPath: '/home/dev/.ssh/project.pem',
  user: 'ops',
};

const SUDO_PASSWORD = 'Sudo-Secret-1!';
const ADMIN_PASSWORD = 'Adm1n-Secret-Pass!';
const REMOTE_TMP = '/tmp/tmp.q1w2e3';

const RECAP_CLEAN =
  'PLAY RECAP *********************************************************************\nlocalhost                  : ok=20   changed=0    unreachable=0    failed=0    skipped=3    rescued=0    ignored=0   \n';

function recapWithChanges(): string {
  return [
    'TASK [ssh : Write the SSH hardening drop-in] ***********************************',
    'changed: [localhost]',
    '',
    'TASK [firewall : Install the ufw-docker rules for the declared Docker address pool] *',
    'changed: [localhost]',
    '',
    'PLAY RECAP *********************************************************************',
    'localhost                  : ok=20   changed=2    unreachable=0    failed=0    skipped=3    rescued=0    ignored=0   ',
  ].join('\n');
}

const RECAP_FAILED = [
  'TASK [coolify : Assert the Coolify admin account exists and registration is closed] *',
  'fatal: [localhost]: FAILED! => {"changed": false, "msg": "Coolify is installed but the admin account is missing. docker logs coolify 2>&1 | grep RootUserSeeder"}',
  '',
  'PLAY RECAP *********************************************************************',
  'localhost                  : ok=10   changed=1    unreachable=0    failed=1    skipped=0    rescued=0    ignored=0   ',
].join('\n');

function probeOutput(options: { id?: string; osRelease?: string; sudo?: string } = {}): string {
  const {
    id = '1000',
    osRelease = 'ID=ubuntu\nVERSION_ID="24.04"',
    sudo = 'rc=0\n',
  } = options;

  return [
    '[os-release]',
    osRelease,
    '[nproc]',
    '2',
    '[meminfo]',
    'MemTotal:        4015148 kB',
    '[df]',
    'Filesystem     1024-blocks     Used Available Capacity Mounted on',
    '/dev/sda1         30298176  4879136  25402656      17% /',
    '[id]',
    id,
    '[sudo]',
    sudo,
  ].join('\n');
}

type CallKind =
  | 'bootstrap'
  | 'cleanup'
  | 'mktemp'
  | 'playbook'
  | 'preflight'
  | 'read-keys'
  | 'root-user'
  | 'upload'
  | 'venv-check';

interface Call {
  argv: string[];
  kind: CallKind;
  stdin?: string;
}

interface FakeOptions {
  bootstrapBusy?: boolean;
  failBootstrap?: boolean;
  keysFile?: Partial<RemoteRunResult>;
  playbook?: Partial<RemoteRunResult>;
  preflight?: string;
  rootUser?: string;
  venvMissing?: boolean;
}

function ok(stdout = ''): RemoteRunResult {
  return { exitCode: 0, stderr: '', stdout };
}

function classify(argv: string[]): CallKind {
  const text = argv.join('\u0000');

  if (text.includes(PREFLIGHT_PROBE_SCRIPT)) {
    return 'preflight';
  }

  if (text.includes(ROOT_USER_PROBE_SCRIPT)) {
    return 'root-user';
  }

  if (argv.at(-1) === '/var/lib/catalyst-deploy/.ssh/authorized_keys') {
    return 'read-keys';
  }

  if (argv[0] === 'mktemp') {
    return 'mktemp';
  }

  if (text.includes('bootstrap.sh')) {
    return 'bootstrap';
  }

  if (text.includes('run-playbook.sh')) {
    return 'playbook';
  }

  if (argv[0] === 'test') {
    return 'venv-check';
  }

  if (argv[0] === 'rm') {
    return 'cleanup';
  }

  throw new Error(`Unexpected remote command: ${argv.join(' ')}`);
}

class FakeRemoteShell implements RemoteShellPort {
  readonly calls: Call[] = [];

  private readonly options: FakeOptions;

  constructor(options: FakeOptions = {}) {
    this.options = options;
  }

  callOf(kind: CallKind): Call {
    const call = this.calls.find((candidate) => candidate.kind === kind);
    if (!call) {
      throw new Error(`No ${kind} call recorded`);
    }

    return call;
  }

  kinds(): CallKind[] {
    return this.calls.map((call) => call.kind);
  }

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    const kind = classify(options.argv);
    this.calls.push({ argv: options.argv, kind, stdin: options.stdin });

    switch (kind) {
      case 'bootstrap': {
        if (this.options.bootstrapBusy) {
          return { exitCode: 75, stderr: '', stdout: '' };
        }

        return this.options.failBootstrap
          ? { exitCode: 1, stderr: 'E: unable to locate package', stdout: '' }
          : ok();
      }

      case 'mktemp': {
        return ok(`${REMOTE_TMP}\n`);
      }

      case 'playbook': {
        return { ...ok(RECAP_CLEAN), ...this.options.playbook };
      }

      case 'preflight': {
        return ok(this.options.preflight ?? probeOutput());
      }

      case 'read-keys': {
        return { ...ok(), ...this.options.keysFile };
      }

      case 'root-user': {
        return ok(this.options.rootUser ?? 'coolify_db=present\nroot_user_count=1\n');
      }

      case 'venv-check': {
        return this.options.venvMissing ? { exitCode: 1, stderr: '', stdout: '' } : ok();
      }

      default: {
        return ok();
      }
    }
  }

  async upload(options: RemoteUploadOptions): Promise<void> {
    this.calls.push({ argv: [options.localDir, options.remoteDir], kind: 'upload' });
  }
}

const silentSpinner: Spinner = { fail() {}, succeed() {}, warn() {} };

function silentLogger(): LoggerPort {
  return {
    error() {},
    header() {},
    info() {},
    logError() {},
    logFilePath: '/dev/null',
    step: () => silentSpinner,
    success() {},
    warn() {},
  };
}

const REGISTRATION_TOKEN = 'AABBCC-registration-token-value';

/** The platform layer only asks for registration tokens: any other call is a bug. */
class FakeCiCd implements CiCdPort {
  readonly tokenRequests: Array<{ repo: string; shellCalls: CallKind[] }> = [];

  private readonly shell: FakeRemoteShell;

  constructor(shell: FakeRemoteShell) {
    this.shell = shell;
  }

  async createRunnerRegistrationToken(params: { repo: string }): Promise<string> {
    this.tokenRequests.push({ repo: params.repo, shellCalls: this.shell.kinds() });

    return REGISTRATION_TOKEN;
  }

  async deleteRunner(): Promise<void> {
    throw new Error('unexpected deleteRunner');
  }

  async deleteVariables(): Promise<void> {
    throw new Error('unexpected deleteVariables');
  }

  async findRunnerByName(): Promise<undefined> {
    throw new Error('unexpected findRunnerByName');
  }

  async listSecretNames(): Promise<string[]> {
    throw new Error('unexpected listSecretNames');
  }

  async listVariables(): Promise<Record<string, string>> {
    throw new Error('unexpected listVariables');
  }

  async setSecrets(): Promise<void> {
    throw new Error('unexpected setSecrets');
  }

  async setVariables(): Promise<void> {
    throw new Error('unexpected setVariables');
  }

  async verifyAuth(): Promise<void> {
    throw new Error('unexpected verifyAuth');
  }
}

function build(
  shell: FakeRemoteShell,
  secrets: { adminPassword?: string; sudoPassword?: string } = {},
  cicd: CiCdPort = new FakeCiCd(shell),
  logger: LoggerPort = silentLogger(),
): CoolifyPlatformAdapter {
  return new CoolifyPlatformAdapter({
    cicd,
    logger,
    remoteShell: shell,
    secrets,
  });
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('Expected the promise to reject');
}

describe('CoolifyPlatformAdapter', () => {
  describe('ensurePlatform', () => {
    it('runs preflight, upload, bootstrap and the playbook in that order', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).ensurePlatform(TARGET);

      expect(shell.kinds()).to.deep.equal([
        'preflight',
        'root-user',
        'mktemp',
        'upload',
        'bootstrap',
        'playbook',
        'cleanup',
      ]);
    });

    it('uploads the bundle into the temporary directory and runs it from there', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).ensurePlatform(TARGET);

      expect(shell.callOf('upload').argv[1]).to.equal(REMOTE_TMP);
      const playbook = shell.callOf('playbook').argv.join(' ');
      expect(playbook).to.include(`${REMOTE_TMP}/coolify-server/run-playbook.sh`);
      expect(playbook).to.include(`${REMOTE_TMP}/coolify-server/site.yml`);
    });

    it('serializes runs with flock -n and applies the playbook locally', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).ensurePlatform(TARGET);

      const { argv } = shell.callOf('playbook');
      expect(argv.slice(argv.indexOf('flock'), argv.indexOf('flock') + 2)).to.deep.equal([
        'flock',
        '-n',
      ]);
      expect(argv.join(' ')).to.include('-c local -i localhost, -e');
      expect(argv).to.not.include('--check');
    });

    it('passes the declarations as extra vars and nothing secret', async () => {
      const shell = new FakeRemoteShell();

      await build(shell, { adminPassword: ADMIN_PASSWORD }).ensurePlatform(TARGET);

      const { argv } = shell.callOf('playbook');
      const vars = JSON.parse(argv[argv.indexOf('-e') + 1]) as Record<string, unknown>;
      expect(vars).to.deep.equal({
        automatic_reboot: '04:00',
        backup_known_hosts: [],
        backup_schedules: [],
        backup_unscheduled: [],
        coolify_admin_email: 'ops@aurora.com',
        coolify_admin_username: 'admin',
        coolify_version: '4.4.6',
        deploy_keys: [],
        docker_address_pool: '172.30.0.0/16',
        full_upgrade: false,
        runner_absent: [],
        runner_identities: [],
        ssh_port: 22,
      });
    });

    it('passes the deploy keys of the run to the playbook as public entries', async () => {
      const shell = new FakeRemoteShell();
      const publicKey =
        'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHm1Vi6P5lT5QHixEuipi6eQH4U65pW catalyst-deploy-alpha.prod';

      await build(shell).ensurePlatform(TARGET, {
        deployKeys: [{ identity: 'alpha.prod', publicKey }],
        fullUpgrade: false,
      });

      const { argv } = shell.callOf('playbook');
      const vars = JSON.parse(argv[argv.indexOf('-e') + 1]) as Record<string, unknown>;
      expect(vars.deploy_keys).to.deep.equal([{ identity: 'alpha.prod', public_key: publicKey }]);
    });

    describe('backups', () => {
      const SFTP: BackupDestination = {
        encryption: true,
        host: 'backups.example.com',
        hostKey: 'backups.example.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPlaceholder',
        path: '/copies',
        port: 22,
        type: 'sftp',
        user: 'shop',
      };
      const withBackups: CoolifyServerTarget = {
        ...TARGET,
        environments: [
          environment('prod', { contents: 'files', retentionDays: 30, schedule: '*-*-* 03:00:00' }),
          environment('dev'),
        ],
      };

      it('passes the schedules and the declared sftp host key of the run to the playbook', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).ensurePlatform(withBackups, { backupDestination: SFTP, fullUpgrade: false });

        const vars = varsOf(shell);
        expect(vars.backup_schedules).to.deep.equal([{ identity: 'alpha.prod', schedule: '*-*-* 03:00:00' }]);
        expect(vars.backup_unscheduled).to.deep.equal(['alpha.dev']);
        expect(vars.backup_known_hosts).to.deep.equal([{ line: SFTP.type === 'sftp' ? SFTP.hostKey : '', project: 'alpha' }]);
      });

      it('passes the same variables to the audit', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).auditPlatform(withBackups, { backupDestination: SFTP });

        const vars = varsOf(shell);
        expect(vars.backup_known_hosts).to.have.length(1);
        expect(vars.backup_schedules).to.have.length(1);
      });

      it('carries no destination secret: only the schedule and the public host key', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).ensurePlatform(withBackups, { backupDestination: SFTP, fullUpgrade: false });

        expect(JSON.stringify(varsOf(shell))).to.not.match(/password|secret|encryption|key_pem|shop/i);
      });
    });

    describe('runner registration token', () => {
      const withRunner: CoolifyServerTarget = {
        ...TARGET,
        environments: [environment('prod', undefined, true), environment('dev')],
      };

      it('requests one token for the repository, after the bootstrap and right before the playbook', async () => {
        const shell = new FakeRemoteShell();
        const cicd = new FakeCiCd(shell);

        await build(shell, {}, cicd).ensurePlatform(withRunner);

        expect(cicd.tokenRequests).to.have.length(1);
        expect(cicd.tokenRequests[0].repo).to.equal('o/p');
        expect(cicd.tokenRequests[0].shellCalls.at(-1)).to.equal('bootstrap');
        expect(cicd.tokenRequests[0].shellCalls).to.not.include('playbook');
      });

      it('sends the token only inside the secrets JSON on stdin, as CATALYST_RUNNER_TOKEN', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).ensurePlatform(withRunner);

        expect(shell.callOf('playbook').stdin).to.equal(
          `${JSON.stringify({ CATALYST_RUNNER_TOKEN: REGISTRATION_TOKEN })}\n`,
        );
      });

      it('sends it after the sudo password and next to the admin password', async () => {
        const shell = new FakeRemoteShell({
          preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }),
          rootUser: 'coolify_db=present\nroot_user_count=0\n',
        });

        await build(shell, { adminPassword: ADMIN_PASSWORD, sudoPassword: SUDO_PASSWORD }).ensurePlatform(withRunner);

        expect(shell.callOf('playbook').stdin).to.equal(
          `${SUDO_PASSWORD}\n${JSON.stringify({
            CATALYST_COOLIFY_ADMIN_PASSWORD: ADMIN_PASSWORD,
            CATALYST_RUNNER_TOKEN: REGISTRATION_TOKEN,
          })}\n`,
        );
      });

      it('keeps the token out of every argument list, every playbook variable and every log line', async () => {
        const shell = new FakeRemoteShell();
        const lines: string[] = [];
        const logger: LoggerPort = {
          ...silentLogger(),
          error: (message) => lines.push(message),
          info: (message) => lines.push(message),
          step(text) {
            lines.push(text);
            return {
              fail: (message) => lines.push(message),
              succeed: (message) => lines.push(message),
              warn: (message) => lines.push(message),
            };
          },
          success: (message) => lines.push(message),
          warn: (message) => lines.push(message),
        };

        await build(shell, {}, new FakeCiCd(shell), logger).ensurePlatform(withRunner);

        for (const call of shell.calls) {
          expect(call.argv.join(' ')).to.not.include(REGISTRATION_TOKEN);
        }

        expect(lines.join('\n')).to.not.include(REGISTRATION_TOKEN);
      });

      it('requests no token when no environment of the server declares a runner', async () => {
        const shell = new FakeRemoteShell();
        const cicd = new FakeCiCd(shell);

        await build(shell, {}, cicd).ensurePlatform({ ...TARGET, environments: [environment('prod')] });

        expect(cicd.tokenRequests).to.deep.equal([]);
        expect(shell.callOf('playbook').stdin).to.equal('{}\n');
      });

      it('requests no token in the audit, which registers nothing', async () => {
        const shell = new FakeRemoteShell();
        const cicd = new FakeCiCd(shell);

        await build(shell, {}, cicd).auditPlatform(withRunner);

        expect(cicd.tokenRequests).to.deep.equal([]);
        expect(shell.callOf('playbook').stdin).to.equal('{}\n');
      });

      it('passes the runner identities of the run to the playbook, in both directions', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).ensurePlatform(withRunner);

        const vars = varsOf(shell);
        expect((vars.runner_identities as Array<{ identity: string }>).map((entry) => entry.identity)).to.deep.equal([
          'alpha.prod',
        ]);
        expect((vars.runner_absent as Array<{ identity: string }>).map((entry) => entry.identity)).to.deep.equal([
          'alpha.dev',
        ]);
      });
    });

    it('passes the full upgrade request of the run to the playbook', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).ensurePlatform(TARGET, { fullUpgrade: true });

      const { argv } = shell.callOf('playbook');
      const vars = JSON.parse(argv[argv.indexOf('-e') + 1]) as Record<string, unknown>;
      expect(vars.full_upgrade).to.equal(true);
    });

    it('reports the changed items by area', async () => {
      const shell = new FakeRemoteShell({ playbook: { stdout: recapWithChanges() } });

      const result = await build(shell).ensurePlatform(TARGET);

      expect(result.changed).to.deep.equal([
        { area: 'ssh', description: 'Write the SSH hardening drop-in' },
        {
          area: 'firewall',
          description: 'Install the ufw-docker rules for the declared Docker address pool',
        },
      ]);
    });

    it('reports nothing changed on a clean run', async () => {
      const result = await build(new FakeRemoteShell()).ensurePlatform(TARGET);

      expect(result.changed).to.deep.equal([]);
    });

    it('reads the root user through docker exec only when the database container exists', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).ensurePlatform(TARGET);

      const script = shell.callOf('root-user').argv.at(-1) ?? '';
      const inspect = script.indexOf('docker inspect coolify-db');
      const exec = script.indexOf('docker exec coolify-db psql');
      expect(inspect).to.be.greaterThan(-1);
      expect(exec).to.be.greaterThan(inspect);
    });

    describe('preflight', () => {
      it('stops before any change when the release is unsupported', async () => {
        const shell = new FakeRemoteShell({
          preflight: probeOutput({ osRelease: 'ID=ubuntu\nVERSION_ID="23.10"' }),
        });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('203.0.113.10');
        expect(message).to.include('23.10');
        expect(message).to.include('24.04');
        expect(shell.kinds()).to.deep.equal(['preflight']);
      });

      it('asks for CATALYST_SUDO_PASSWORD when sudo needs one and none was supplied', async () => {
        const shell = new FakeRemoteShell({
          preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }),
        });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('CATALYST_SUDO_PASSWORD');
        expect(shell.kinds()).to.deep.equal(['preflight']);
      });
    });

    describe('privileges', () => {
      it('adds no sudo when the SSH user is root', async () => {
        const shell = new FakeRemoteShell({ preflight: probeOutput({ id: '0' }) });

        await build(shell).ensurePlatform(TARGET);

        for (const kind of ['root-user', 'bootstrap', 'playbook'] as const) {
          expect(shell.callOf(kind).argv[0], kind).to.not.equal('sudo');
        }
      });

      it('uses sudo -n when sudo needs no password', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).ensurePlatform(TARGET);

        for (const kind of ['root-user', 'bootstrap', 'playbook'] as const) {
          expect(shell.callOf(kind).argv.slice(0, 2), kind).to.deep.equal(['sudo', '-n']);
        }
      });

      it('feeds the sudo password to sudo -S through stdin, as the first line', async () => {
        const shell = new FakeRemoteShell({
          preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }),
        });

        await build(shell, { sudoPassword: SUDO_PASSWORD }).ensurePlatform(TARGET);

        for (const kind of ['root-user', 'bootstrap', 'playbook'] as const) {
          const call = shell.callOf(kind);
          expect(call.argv.slice(0, 4), kind).to.deep.equal(['sudo', '-S', '-p', '']);
          expect(call.stdin?.startsWith(`${SUDO_PASSWORD}\n`), kind).to.equal(true);
        }
      });

      it('does not send a sudo password that sudo does not ask for', async () => {
        const shell = new FakeRemoteShell();

        await build(shell, { sudoPassword: SUDO_PASSWORD }).ensurePlatform(TARGET);

        for (const call of shell.calls) {
          expect(call.stdin ?? '').to.not.include(SUDO_PASSWORD);
        }
      });
    });

    describe('secrets', () => {
      const ABSENT = 'coolify_db=present\nroot_user_count=0\n';

      it('sends the admin password on stdin when the root user is absent', async () => {
        const shell = new FakeRemoteShell({ rootUser: ABSENT });

        await build(shell, { adminPassword: ADMIN_PASSWORD }).ensurePlatform(TARGET);

        expect(shell.callOf('playbook').stdin).to.equal(
          `${JSON.stringify({ CATALYST_COOLIFY_ADMIN_PASSWORD: ADMIN_PASSWORD })}\n`,
        );
      });

      it('sends the sudo password first and the admin secrets after it', async () => {
        const shell = new FakeRemoteShell({
          preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }),
          rootUser: ABSENT,
        });

        await build(shell, {
          adminPassword: ADMIN_PASSWORD,
          sudoPassword: SUDO_PASSWORD,
        }).ensurePlatform(TARGET);

        expect(shell.callOf('playbook').stdin).to.equal(
          `${SUDO_PASSWORD}\n${JSON.stringify({ CATALYST_COOLIFY_ADMIN_PASSWORD: ADMIN_PASSWORD })}\n`,
        );
      });

      it('does not send the admin password when the root user exists', async () => {
        const shell = new FakeRemoteShell();

        await build(shell, { adminPassword: ADMIN_PASSWORD }).ensurePlatform(TARGET);

        expect(shell.callOf('playbook').stdin).to.equal('{}\n');
      });

      it('keeps every secret out of every argument list', async () => {
        const shell = new FakeRemoteShell({
          preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }),
          rootUser: ABSENT,
        });

        await build(shell, {
          adminPassword: ADMIN_PASSWORD,
          sudoPassword: SUDO_PASSWORD,
        }).ensurePlatform(TARGET);

        for (const call of shell.calls) {
          const argv = call.argv.join(' ');
          expect(argv).to.not.include(SUDO_PASSWORD);
          expect(argv).to.not.include(ADMIN_PASSWORD);
        }
      });

      it('stops before uploading when the admin password is required and missing', async () => {
        const shell = new FakeRemoteShell({ rootUser: ABSENT });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
        expect(shell.kinds()).to.deep.equal(['preflight', 'root-user']);
      });

      it('stops before uploading when the admin password breaks the rules, without echoing it', async () => {
        const shell = new FakeRemoteShell({ rootUser: ABSENT });

        const message = await rejection(
          build(shell, { adminPassword: 'weakpw' }).ensurePlatform(TARGET),
        );

        expect(message).to.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
        expect(message).to.not.include('weakpw');
        expect(shell.kinds()).to.deep.equal(['preflight', 'root-user']);
      });
    });

    describe('failures', () => {
      it('removes the temporary directory when the playbook fails', async () => {
        const shell = new FakeRemoteShell({
          playbook: { exitCode: 2, stdout: RECAP_FAILED },
        });

        await rejection(build(shell).ensurePlatform(TARGET));

        const cleanup = shell.callOf('cleanup');
        expect(cleanup.argv).to.deep.equal(['rm', '-rf', REMOTE_TMP]);
      });

      it('removes the temporary directory when the bootstrap fails', async () => {
        const shell = new FakeRemoteShell({ failBootstrap: true });

        await rejection(build(shell).ensurePlatform(TARGET));

        expect(shell.kinds().at(-1)).to.equal('cleanup');
      });

      it('runs the bootstrap under the same lock as the playbook', async () => {
        const shell = new FakeRemoteShell();

        await build(shell).ensurePlatform(TARGET);

        const bootstrap = shell.callOf('bootstrap').argv.join(' ');
        const playbook = shell.callOf('playbook').argv.join(' ');
        const lock = '/run/lock/catalyst-provision.lock';
        expect(bootstrap).to.include(`flock -n -E 75 ${lock}`);
        expect(playbook).to.include(`flock -n -E 75 ${lock}`);
      });

      it('maps a busy lock at the bootstrap to the another-run-in-progress error and still cleans up', async () => {
        const shell = new FakeRemoteShell({ bootstrapBusy: true });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('another provisioning run is in progress');
        expect(message).to.include('203.0.113.10');
        expect(shell.kinds()).to.not.include('playbook');
        expect(shell.kinds().at(-1)).to.equal('cleanup');
      });

      it('names the server, the failed task and the Coolify admin hint', async () => {
        const shell = new FakeRemoteShell({
          playbook: { exitCode: 2, stdout: RECAP_FAILED },
        });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('203.0.113.10');
        expect(message).to.include('Assert the Coolify admin account');
        expect(message).to.include('grep RootUserSeeder');
      });

      it('maps a busy lock to the another-run-in-progress error', async () => {
        const shell = new FakeRemoteShell({ playbook: { exitCode: 75 } });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('another provisioning run is in progress');
        expect(message).to.include('203.0.113.10');
      });

      it('reports the stderr of a run that never reached a recap', async () => {
        const shell = new FakeRemoteShell({
          playbook: { exitCode: 1, stderr: 'ERROR! the playbook could not be found', stdout: '' },
        });

        const message = await rejection(build(shell).ensurePlatform(TARGET));

        expect(message).to.include('the playbook could not be found');
      });
    });
  });

  describe('readDeployKeys', () => {
    const ENTRIES_FILE = '/var/lib/catalyst-deploy/.ssh/authorized_keys';
    const publicKey =
      'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHm1Vi6P5lT5QHixEuipi6eQH4U65pW catalyst-deploy-alpha.prod';

    it('reads the root-owned entries file with the privilege of the SSH user, after the preflight', async () => {
      const shell = new FakeRemoteShell({
        keysFile: {
          stdout: `restrict,command="/usr/local/lib/catalyst/catalyst-deploy alpha.prod" ${publicKey}\nssh-rsa AAAA hand-added\n`,
        },
      });

      const keys = await build(shell).readDeployKeys(TARGET);

      expect(keys).to.deep.equal([{ identity: 'alpha.prod', publicKey }]);
      expect(shell.kinds()).to.deep.equal(['preflight', 'read-keys']);
      const { argv } = shell.callOf('read-keys');
      expect(argv.slice(0, 4)).to.deep.equal(['sudo', '-n', 'sh', '-c']);
      expect(argv.slice(5)).to.deep.equal(['sh', ENTRIES_FILE]);
    });

    it("reads every project's entries and none of the earlier environment-only format", async () => {
      const beta = publicKey.replace('alpha.prod', 'beta.prod');
      const oldFormat = publicKey.replace('alpha.prod', 'prod');
      const shell = new FakeRemoteShell({
        keysFile: {
          stdout: [
            `restrict,command="/usr/local/lib/catalyst/catalyst-deploy alpha.prod" ${publicKey}`,
            `restrict,command="/usr/local/lib/catalyst/catalyst-deploy beta.prod" ${beta}`,
            `restrict,command="/usr/local/lib/catalyst/catalyst-deploy prod" ${oldFormat}`,
          ].join('\n'),
        },
      });

      const keys = await build(shell).readDeployKeys(TARGET);

      expect(keys.map((key) => key.identity)).to.deep.equal(['alpha.prod', 'beta.prod']);
    });

    it('feeds the sudo password on stdin only when sudo asks for one', async () => {
      const shell = new FakeRemoteShell({ preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }) });

      await build(shell, { sudoPassword: SUDO_PASSWORD }).readDeployKeys(TARGET);

      const call = shell.callOf('read-keys');
      expect(call.argv.slice(0, 6)).to.deep.equal(['sudo', '-S', '-p', '', 'sh', '-c']);
      expect(call.argv.at(-1)).to.equal(ENTRIES_FILE);
      expect(call.stdin).to.equal(`${SUDO_PASSWORD}\n`);
      expect(call.argv.join(' ')).to.not.include(SUDO_PASSWORD);
    });

    it('counts a missing file (the distinct exit code) as no entries', async () => {
      const shell = new FakeRemoteShell({ keysFile: { exitCode: 3 } });

      expect(await build(shell).readDeployKeys(TARGET)).to.deep.equal([]);
    });

    it('fails, naming the host and the file, when the file cannot be read', async () => {
      const shell = new FakeRemoteShell({
        keysFile: { exitCode: 1, stderr: 'cat: /var/lib/catalyst-deploy/.ssh/authorized_keys: Permission denied' },
      });

      const message = await rejection(build(shell).readDeployKeys(TARGET));

      expect(message).to.include(TARGET.host);
      expect(message).to.include(ENTRIES_FILE);
      expect(message).to.include('Permission denied');
    });

    it('fails on a wrong sudo password instead of reading no entries, without leaking it', async () => {
      const shell = new FakeRemoteShell({
        keysFile: { exitCode: 1, stderr: 'sudo: 1 incorrect password attempt' },
        preflight: probeOutput({ sudo: 'rc=1\nsudo: a password is required\n' }),
      });

      const message = await rejection(
        build(shell, { sudoPassword: SUDO_PASSWORD }).readDeployKeys(TARGET),
      );

      expect(message).to.include('incorrect password');
      expect(message).to.not.include(SUDO_PASSWORD);
    });
  });

  describe('auditPlatform', () => {
    it('judges the default declared state: the full upgrade is never requested', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).auditPlatform(TARGET);

      const { argv } = shell.callOf('playbook');
      const vars = JSON.parse(argv[argv.indexOf('-e') + 1]) as Record<string, unknown>;
      expect(vars.full_upgrade).to.equal(false);
    });

    it('judges the keys it is given, as the entries of the deploy account', async () => {
      const shell = new FakeRemoteShell();
      const publicKey =
        'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHm1Vi6P5lT5QHixEuipi6eQH4U65pW catalyst-deploy-alpha.prod';

      await build(shell).auditPlatform(TARGET, { deployKeys: [{ identity: 'alpha.prod', publicKey }] });

      const { argv } = shell.callOf('playbook');
      const vars = JSON.parse(argv[argv.indexOf('-e') + 1]) as Record<string, unknown>;
      expect(vars.deploy_keys).to.deep.equal([{ identity: 'alpha.prod', public_key: publicKey }]);
      expect(argv).to.include('--check');
    });

    it('never runs the bootstrap', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).auditPlatform(TARGET);

      expect(shell.kinds()).to.not.include('bootstrap');
      const everything = shell.calls.map((call) => call.argv.join(' ')).join('\n');
      expect(everything).to.not.match(/apt-get|python3 -m venv|pip install|ansible-galaxy|bootstrap\.sh/);
    });

    it('checks the venv of the pinned requirements before the run', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).auditPlatform(TARGET);

      expect(shell.kinds()).to.deep.equal([
        'preflight',
        'mktemp',
        'venv-check',
        'upload',
        'playbook',
        'cleanup',
      ]);
      const { argv } = shell.callOf('venv-check');
      expect(argv[0]).to.equal('test');
      expect(argv.at(-1)).to.match(/^\/opt\/catalyst\/ansible\/[\da-f]{12}\/\.complete$/);
      expect(shell.callOf('playbook').argv.join(' ')).to.include(
        argv.at(-1)?.replace('/.complete', '') ?? 'missing',
      );
    });

    it('fails before ansible-playbook when the venv is missing, and removes the temporary directory', async () => {
      const shell = new FakeRemoteShell({ venvMissing: true });

      const message = await rejection(build(shell).auditPlatform(TARGET));

      expect(message).to.include('203.0.113.10');
      expect(message).to.include('never provisioned');
      expect(message).to.include('different pinned versions');
      expect(message).to.include('catalyst provision');
      expect(shell.kinds()).to.not.include('playbook');
      expect(shell.kinds().at(-1)).to.equal('cleanup');
    });

    it('runs the playbook with --check --diff', async () => {
      const shell = new FakeRemoteShell();

      await build(shell).auditPlatform(TARGET);

      const { argv } = shell.callOf('playbook');
      expect(argv).to.include('--check');
      expect(argv).to.include('--diff');
    });

    it('never sends the admin password, even when the root user is absent', async () => {
      const shell = new FakeRemoteShell({
        rootUser: 'coolify_db=present\nroot_user_count=0\n',
      });

      await build(shell, { adminPassword: ADMIN_PASSWORD }).auditPlatform(TARGET);

      expect(shell.callOf('playbook').stdin).to.equal('{}\n');
    });

    it('does not require the admin password', async () => {
      const shell = new FakeRemoteShell({
        rootUser: 'coolify_db=present\nroot_user_count=0\n',
      });

      const audit = await build(shell).auditPlatform(TARGET);

      expect(audit.drifted).to.deep.equal([]);
    });

    it('reports the drifted items', async () => {
      const shell = new FakeRemoteShell({ playbook: { stdout: recapWithChanges() } });

      const audit = await build(shell).auditPlatform(TARGET);

      expect(audit.drifted.map((item) => item.area)).to.deep.equal(['ssh', 'firewall']);
    });

    it('fails, instead of reporting drift, when a check-mode task fails', async () => {
      const shell = new FakeRemoteShell({
        playbook: { exitCode: 2, stdout: RECAP_FAILED },
      });

      await rejection(build(shell).auditPlatform(TARGET));
    });
  });
});
