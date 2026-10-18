import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { LoggerPort } from '../../../src/deploy/ports/logger.port.js';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.js';

import BackupRestore from '../../../src/commands/backup/restore.js';
import {
  COPY_ID,
  envReadsDuring,
  failureOf,
  ok,
  RecordingLogger,
  runCommandClass,
  ScriptServer,
  TOKEN,
  writeBackupConfig,
} from './support.js';

describe('backup restore', () => {
  let dir: string;
  let logger: RecordingLogger;
  let server: ScriptServer;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'backup-restore-'));
    logger = new RecordingLogger();
    server = new ScriptServer();
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  class TestRestore extends BackupRestore {
    protected override createLogger(): LoggerPort {
      return logger;
    }

    protected override createRemoteShell(): RemoteShellPort {
      return server;
    }

    override log(): void {}
  }

  const restore = (args: string[]) => runCommandClass(TestRestore, args);

  it('shows help with its flags', async () => {
    const { stdout } = await runCommand('backup restore --help');

    expect(stdout).to.contain('--env');
    expect(stdout).to.contain('--copy');
  });

  it('requires --env and --copy', async () => {
    const config = writeBackupConfig(dir);

    expect(await failureOf(() => restore(['--config', config, '--copy', COPY_ID]))).to.match(/env/i);
    expect(await failureOf(() => restore(['--config', config, '--env', 'prod']))).to.match(/copy/i);
    expect(server.calls).to.have.length(0);
  });

  it('rejects a malformed copy id before any adapter call', async () => {
    const config = writeBackupConfig(dir);

    for (const bad of ['nope', 'ABCDEFGHJK', 'abcdefghj0', `${COPY_ID}1`]) {
      // eslint-disable-next-line no-await-in-loop
      const message = await failureOf(() => restore(['--config', config, '--env', 'prod', '--copy', bad]));

      expect(message, bad).to.contain('copy id');
    }

    expect(server.calls).to.have.length(0);
  });

  it('fails for an environment without backups and for a provider other than coolify', async () => {
    expect(
      await failureOf(() => restore(['--config', writeBackupConfig(dir), '--env', 'dev', '--copy', COPY_ID])),
    ).to.contain('environments.dev.backups');
    expect(
      await failureOf(() => restore(['--config', writeBackupConfig(dir, 'azure'), '--env', 'prod', '--copy', COPY_ID])),
    ).to.contain('coolify');
    expect(server.calls).to.have.length(0);
  });

  it('restores the copy with the token on stdin only, and prints each step and the result', async () => {
    server.answers.set('restore', ok('downloading the copy\nstopping the backend\nrestored abcdefghjk\n'));

    await restore(['--config', writeBackupConfig(dir), '--env', 'prod', '--copy', COPY_ID]);

    expect(server.scripts[0].argv.slice(-3)).to.deep.equal(['restore', 'demo.prod', COPY_ID]);
    expect(server.scripts[0].stdin).to.contain(TOKEN);
    expect(server.calls.map((call) => call.argv.join(' ')).join('\n')).to.not.contain(TOKEN);
    expect(logger.lines.join('\n')).to.contain('stopping the backend');
    expect(logger.lines.join('\n')).to.contain(`Restored copy ${COPY_ID}`);
  });

  it('fails naming the id when no complete copy has it', async () => {
    server.answers.set('restore', { exitCode: 4, stderr: '', stdout: '' });

    const message = await failureOf(() =>
      restore(['--config', writeBackupConfig(dir), '--env', 'prod', '--copy', COPY_ID]),
    );

    expect(message).to.contain(COPY_ID);
  });

  it('reads no destination secret from the environment', async () => {
    const config = writeBackupConfig(dir);

    const reads = await envReadsDuring(() => restore(['--config', config, '--env', 'prod', '--copy', COPY_ID]));

    expect(reads.filter((name) => name.startsWith('CATALYST_BACKUP_'))).to.deep.equal([]);
  });
});
