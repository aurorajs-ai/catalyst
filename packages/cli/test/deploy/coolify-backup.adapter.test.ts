import { expect } from 'chai';

import type { BackupDestination } from '../../src/deploy/domain/backup-declaration.js';
import type { BackupDestinationSecrets } from '../../src/deploy/domain/backup-secrets.js';
import type { CoolifyEnvironmentTarget } from '../../src/deploy/domain/deployment-resolver.js';
import type { LoggerPort, Spinner } from '../../src/deploy/ports/logger.port.js';
import type { RemoteRunOptions, RemoteRunResult, RemoteShellPort } from '../../src/deploy/ports/remote-shell.port.js';

import { CoolifyBackupAdapter } from '../../src/deploy/adapters/coolify-backup.adapter.js';
import { BACKUP_SCRIPT_PATH } from '../../src/deploy/domain/backup-entry-point.js';
import { renderEnvironmentSettings } from '../../src/deploy/domain/backup-settings.js';
import { PREFLIGHT_PROBE_SCRIPT } from '../../src/deploy/domain/preflight.js';

const SUDO_PASSWORD = 'Sudo-Secret-Value-1!';
const ACCESS_KEY = 'AKIA-ACCESS-SECRET';
const SECRET_KEY = 'SECRET-KEY-VALUE';
const ENCRYPTION_PASSWORD = 'ENCRYPTION-SECRET';
const TOKEN = '42|SessionTokenSecret0123456789AbCdEfGhIjKlMnOp';
const ID = 'abcdefghjk';

const DESTINATION: BackupDestination = {
  bucket: 'copies',
  encryption: false,
  endpoint: 'https://s3.example.com',
  path: 'shop',
  region: 'eu-west-1',
  type: 's3',
};
const SECRETS: BackupDestinationSecrets = { credentials: { accessKey: ACCESS_KEY, secretKey: SECRET_KEY, type: 's3' } };

function target(name = 'prod', server = '203.0.113.10'): CoolifyEnvironmentTarget {
  return {
    back: {
      database: { name: 'prod_db', type: 'postgresql', user: 'prod_user' },
      dir: 'backend',
      dotEnvEnc: `.env.${name}.enc`,
      image: 'ghcr.io/o/p/backend',
      redis: false,
    },
    backups: { contents: 'db+files', retentionDays: 30, schedule: 'daily' },
    front: { envConfiguration: name, image: 'ghcr.io/o/p/frontend' },
    name,
    project: { name: 'alpha', repo: 'o/p' },
    runner: false,
    server: { host: server, port: 22, privateKeyPath: '/k', user: 'ubuntu' },
    source: 'main',
  };
}

const RESOURCES = { backendUuid: 'backend1', postgresUuid: 'pg1' };

interface ScriptCall {
  argv: string[];
  stdin: string | undefined;
  subcommand: string;
}

/** A server whose script answers per subcommand; everything else is the session and the probe. */
class FakeServer implements RemoteShellPort {
  readonly all: RemoteRunOptions[] = [];
  readonly answers = new Map<string, RemoteRunResult>();
  revokeAnswer = '1\n';
  revoked = 0;
  readonly scripts: ScriptCall[] = [];
  readonly sessions: string[] = [];
  sudo: 'password' | 'passwordless' = 'password';

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    this.all.push(options);
    const text = options.argv.join(' ');

    if (text.includes(PREFLIGHT_PROBE_SCRIPT)) {
      return ok(
        this.sudo === 'password'
          ? '[id]\n1000\n[sudo]\nrc=1\nsudo: a password is required\n'
          : '[id]\n1000\n[sudo]\nrc=0\n',
      );
    }

    if (text.includes('createToken("catalyst-provision')) {
      this.sessions.push(options.argv.at(-1)!);
      return ok(`TOKEN=${TOKEN}\n`);
    }

    if (text.includes('->delete();')) {
      this.revoked += 1;
      return ok(this.revokeAnswer);
    }

    const index = options.argv.indexOf(BACKUP_SCRIPT_PATH);
    if (index === -1) {
      throw new Error(`Unexpected remote command: ${text.slice(0, 120)}`);
    }

    const subcommand = options.argv[index + 1];
    this.scripts.push({ argv: options.argv, stdin: options.stdin, subcommand });

    return this.answers.get(subcommand) ?? ok('');
  }

  async upload(): Promise<void> {}
}

const ok = (stdout: string): RemoteRunResult => ({ exitCode: 0, stderr: '', stdout });

class RecordingLogger implements LoggerPort {
  readonly lines: string[] = [];
  readonly logFilePath = '/dev/null';

  error(message: string): void {
    this.lines.push(message);
  }

  header(message: string): void {
    this.lines.push(message);
  }

  info(message: string): void {
    this.lines.push(message);
  }

  logError(message: string, error: unknown): void {
    this.lines.push(message, String(error));
  }

  step(message: string): Spinner {
    this.lines.push(message);

    return { fail() {}, succeed() {}, warn() {} };
  }

  success(message: string): void {
    this.lines.push(message);
  }

  warn(message: string): void {
    this.lines.push(message);
  }
}

function rig(
  options: { destination?: BackupDestination; secrets?: BackupDestinationSecrets | false } = {},
): { adapter: CoolifyBackupAdapter; logger: RecordingLogger; server: FakeServer } {
  const server = new FakeServer();
  const logger = new RecordingLogger();
  const adapter = new CoolifyBackupAdapter({
    destination: options.destination ?? DESTINATION,
    logger,
    remoteShell: server,
    secrets: {
      destination: options.secrets === false ? undefined : (options.secrets ?? SECRETS),
      sudoPassword: SUDO_PASSWORD,
    },
  });

  return { adapter, logger, server };
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('Expected the promise to reject');
}

const argvOf = (server: FakeServer): string => server.all.map((call) => call.argv.join(' ')).join('\n');

describe('CoolifyBackupAdapter', () => {
  describe('ensureBackups', () => {
    it('sends the destination configuration and the settings through the script, on stdin after the sudo head', async () => {
      const { adapter, server } = rig();
      server.answers.set('configure-destination', ok('WRITTEN\n'));
      server.answers.set('configure-environment', ok('WRITTEN\n'));

      await adapter.ensureBackups(target(), RESOURCES);

      expect(server.scripts.map((call) => call.subcommand)).to.deep.equal(['configure-destination', 'configure-environment']);
      const [destination, settings] = server.scripts;
      expect(destination.argv.slice(-2)).to.deep.equal(['configure-destination', 'alpha']);
      expect(settings.argv.slice(-2)).to.deep.equal(['configure-environment', 'alpha.prod']);
      for (const call of server.scripts) {
        expect(call.argv.slice(0, 4)).to.deep.equal(['sudo', '-S', '-p', '']);
        expect(call.stdin!.startsWith(`${SUDO_PASSWORD}\n`)).to.equal(true);
      }

      expect(destination.stdin).to.include('[catalyst-alpha-base]');
      expect(destination.stdin).to.include(`access_key_id = ${ACCESS_KEY}`);
      expect(destination.stdin).to.include(`secret_access_key = ${SECRET_KEY}`);
      expect(settings.stdin).to.equal(
        `${SUDO_PASSWORD}\n${renderEnvironmentSettings({
          backendUuid: 'backend1',
          contents: 'db+files',
          postgres: { database: 'prod_db', user: 'prod_user', uuid: 'pg1' },
          retentionDays: 30,
        })}`,
      );
    });

    it('sends the destination configuration once per project and server, and the settings per environment', async () => {
      const { adapter, server } = rig();
      server.answers.set('configure-destination', ok('WRITTEN\n'));
      server.answers.set('configure-environment', ok('WRITTEN\n'));

      await adapter.ensureBackups(target('prod'), RESOURCES);
      await adapter.ensureBackups(target('dev'), RESOURCES);
      await adapter.ensureBackups(target('qa', '198.51.100.7'), RESOURCES);

      const subcommands = server.scripts.map((call) => `${call.subcommand} ${call.argv.at(-1)}`);
      expect(subcommands.filter((entry) => entry.startsWith('configure-destination'))).to.have.length(2);
      expect(subcommands.filter((entry) => entry.startsWith('configure-environment'))).to.deep.equal([
        'configure-environment alpha.prod',
        'configure-environment alpha.dev',
        'configure-environment alpha.qa',
      ]);
    });

    it('reports an item only for what the script wrote', async () => {
      const { adapter, server } = rig();
      server.answers.set('configure-destination', ok('WRITTEN\n'));
      server.answers.set('configure-environment', ok('UNCHANGED\n'));

      const items = await adapter.ensureBackups(target(), RESOURCES);

      expect(items).to.deep.equal([{ area: 'backup', description: 'wrote the destination configuration of alpha' }]);

      const second = rig();
      second.server.answers.set('configure-destination', ok('UNCHANGED\n'));
      second.server.answers.set('configure-environment', ok('WRITTEN\n'));

      expect(await second.adapter.ensureBackups(target(), RESOURCES)).to.deep.equal([
        { area: 'backup', description: 'wrote the backup settings of prod' },
      ]);
    });

    it('reports nothing when both are unchanged', async () => {
      const { adapter, server } = rig();
      server.answers.set('configure-destination', ok('UNCHANGED\n'));
      server.answers.set('configure-environment', ok('UNCHANGED\n'));

      expect(await adapter.ensureBackups(target(), RESOURCES)).to.deep.equal([]);
    });

    it('throws when built without destination secrets, before any remote call', async () => {
      const { adapter, server } = rig({ secrets: false });

      const message = await rejection(adapter.ensureBackups(target(), RESOURCES));

      expect(message).to.include('destination');
      expect(server.all).to.have.length(0);
    });

    it('throws for an environment that declares no backups', async () => {
      const { adapter, server } = rig();
      const without = target();
      delete without.backups;

      expect(await rejection(adapter.ensureBackups(without, RESOURCES))).to.include('backups');
      expect(server.all).to.have.length(0);
    });

    it('carries the encryption password only in the destination configuration, never in the settings', async () => {
      const encrypted = { ...DESTINATION, encryption: true } as BackupDestination;
      const secrets = { ...SECRETS, encryptionPassword: ENCRYPTION_PASSWORD };
      const { adapter, server } = rig({ destination: encrypted, secrets });
      server.answers.set('configure-destination', ok('WRITTEN\n'));
      server.answers.set('configure-environment', ok('WRITTEN\n'));

      await adapter.ensureBackups(target(), RESOURCES);

      expect(server.scripts[0].stdin).to.include(`password = ${ENCRYPTION_PASSWORD}`);
      expect(server.scripts[0].stdin).to.include('type = crypt');
      expect(server.scripts[1].stdin).to.not.include('ENCRYPTED');
      expect(server.scripts[1].stdin).to.not.include(ENCRYPTION_PASSWORD);
    });

    it('does not use sudo with a passwordless server, and sends no head', async () => {
      const { adapter, server } = rig();
      server.sudo = 'passwordless';
      server.answers.set('configure-destination', ok('WRITTEN\n'));
      server.answers.set('configure-environment', ok('WRITTEN\n'));

      await adapter.ensureBackups(target(), RESOURCES);

      expect(server.scripts[0].argv.slice(0, 2)).to.deep.equal(['sudo', '-n']);
      expect(server.scripts[0].stdin!.startsWith(SUDO_PASSWORD)).to.equal(false);
    });
  });

  describe('listCopies, runBackup and lastSuccess', () => {
    it('lists the copies the script prints', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('list', ok(`${ID}\t20261017T030005Z\t1048576\tdb+files\n`));

      expect(await adapter.listCopies(target())).to.deep.equal([
        { bytes: 1_048_576, contents: 'db+files', date: new Date('2026-10-17T03:00:05Z'), id: ID },
      ]);
      expect(server.scripts[0].argv.slice(-2)).to.deep.equal(['list', 'alpha.prod']);
    });

    it('returns the id of the new copy', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('run', ok(`dumping the database\nCOPY=${ID}\n`));

      expect(await adapter.runBackup(target())).to.deep.equal({ id: ID });
    });

    it('reads the last success, or nothing', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('last', ok(`20261017T030112Z ${ID}\n`));
      expect(await adapter.lastSuccess(target())).to.deep.equal({ date: new Date('2026-10-17T03:01:12Z'), id: ID });

      server.answers.set('last', ok('never\n'));
      expect(await adapter.lastSuccess(target())).to.equal(undefined);
    });

    it('works with no destination secrets', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('list', ok(''));

      expect(await adapter.listCopies(target())).to.deep.equal([]);
    });
  });

  describe('exit codes', () => {
    const cases: Array<[number, string, string]> = [
      [3, 'list', 'catalyst provision'],
      [4, 'run', 'no complete copy'],
      [75, 'last', 'in progress'],
    ];

    for (const [code, subcommand, text] of cases) {
      it(`turns ${code} into its error`, async () => {
        const { adapter, server } = rig({ secrets: false });
        server.answers.set(subcommand, { exitCode: code, stderr: '', stdout: '' });
        const calls = {
          last: () => adapter.lastSuccess(target()),
          list: () => adapter.listCopies(target()),
          run: () => adapter.runBackup(target()),
        } as Record<string, () => Promise<unknown>>;

        expect(await rejection(calls[subcommand]())).to.include(text);
      });
    }

    it('reports the last stderr line of any other failure', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('run', { exitCode: 1, stderr: 'dumping\ncatalyst-backup: upload failed\n', stdout: '' });

      const message = await rejection(adapter.runBackup(target()));

      expect(message).to.include('upload failed');
      expect(message).to.not.include('dumping');
    });

    it('maps an unknown copy of a restore to its error, naming the id', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('restore', { exitCode: 4, stderr: '', stdout: '' });

      expect(await rejection(adapter.restoreCopy(target(), ID))).to.include(`no complete copy ${ID}`);
    });
  });

  describe('restoreCopy', () => {
    it('opens a session with deploy, write and read, never root, and sends the token only on stdin', async () => {
      const { adapter, server } = rig({ secrets: false });

      await adapter.restoreCopy(target(), ID);

      expect(server.sessions).to.have.length(1);
      expect(server.sessions[0]).to.include('["deploy","write","read"]');
      expect(server.sessions[0]).to.not.include('root');
      const [call] = server.scripts;
      expect(call.argv.slice(-3)).to.deep.equal(['restore', 'alpha.prod', ID]);
      expect(call.stdin).to.equal(`${SUDO_PASSWORD}\n${TOKEN}\n`);
      expect(argvOf(server)).to.not.include(TOKEN);
    });

    it('revokes the token after a successful restore', async () => {
      const { adapter, server } = rig({ secrets: false });

      await adapter.restoreCopy(target(), ID);

      expect(server.revoked).to.equal(1);
    });

    it('revokes it when the restore fails, and reports the restore failure', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.answers.set('restore', { exitCode: 1, stderr: 'catalyst-backup: database import failed\n', stdout: '' });

      const message = await rejection(adapter.restoreCopy(target(), ID));

      expect(message).to.include('database import failed');
      expect(server.revoked).to.equal(1);
    });

    it('reports a copy that holds a database although the settings declare none as a failure, not as "not set up"', async () => {
      const { adapter, server } = rig({ secrets: false });
      const reason = 'catalyst-backup: the copy holds a database but the settings of alpha.prod declare none';
      server.answers.set('restore', { exitCode: 1, stderr: `${reason}\n`, stdout: '' });

      const message = await rejection(adapter.restoreCopy(target(), ID));

      expect(message).to.include('the copy holds a database but the settings of alpha.prod declare none');
      expect(message).to.not.include('not set up');
      expect(server.revoked).to.equal(1);
    });

    it('revokes it when the call throws', async () => {
      const { adapter, server } = rig({ secrets: false });
      const original = server.run.bind(server);
      server.run = async (options) => {
        if (options.argv.includes(BACKUP_SCRIPT_PATH)) {
          throw new Error('The SSH connection dropped');
        }

        return original(options);
      };

      expect(await rejection(adapter.restoreCopy(target(), ID))).to.include('dropped');
      expect(server.revoked).to.equal(1);
    });

    it('fails the command when the revoke fails', async () => {
      const { adapter, server } = rig({ secrets: false });
      server.revokeAnswer = '0\n';

      expect(await rejection(adapter.restoreCopy(target(), ID))).to.include('revoke');
    });

    it('rejects a malformed copy id before any remote call', async () => {
      const { adapter, server } = rig({ secrets: false });

      expect(await rejection(adapter.restoreCopy(target(), 'nope'))).to.include('copy id');
      expect(server.all).to.have.length(0);
    });
  });

  describe('secrets', () => {
    it('appear in no argv, result, log line or error message', async () => {
      const secrets = { ...SECRETS, encryptionPassword: ENCRYPTION_PASSWORD };
      const { adapter, logger, server } = rig({ destination: { ...DESTINATION, encryption: true } as BackupDestination, secrets });
      server.answers.set('configure-destination', ok('WRITTEN\n'));
      server.answers.set('configure-environment', ok('WRITTEN\n'));
      server.answers.set('run', ok(`COPY=${ID}\n`));
      const messages: string[] = [];

      const items = await adapter.ensureBackups(target(), RESOURCES);
      await adapter.runBackup(target());
      server.answers.set('restore', { exitCode: 1, stderr: 'catalyst-backup: start failed\n', stdout: '' });
      messages.push(await rejection(adapter.restoreCopy(target(), ID)));

      const everything = JSON.stringify([argvOf(server), items, logger.lines, messages]);
      for (const secret of [ACCESS_KEY, SECRET_KEY, ENCRYPTION_PASSWORD, TOKEN, SUDO_PASSWORD]) {
        expect(everything, secret).to.not.include(secret);
      }
    });
  });
});
