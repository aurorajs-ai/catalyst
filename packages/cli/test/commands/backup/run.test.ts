import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { LoggerPort } from '../../../src/deploy/ports/logger.port.ts';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.ts';

import BackupRun from '../../../src/commands/backup/run.ts';
import {
  COPY_ID,
  envReadsDuring,
  failureOf,
  ok,
  RecordingLogger,
  runCommandClass,
  ScriptServer,
  writeBackupConfig,
} from './support.ts';

describe('backup run', () => {
  let dir: string;
  let server: ScriptServer;
  let out: string[];

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'backup-run-'));
    server = new ScriptServer();
    out = [];
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  class TestRun extends BackupRun {
    protected override createLogger(): LoggerPort {
      return new RecordingLogger();
    }

    protected override createRemoteShell(): RemoteShellPort {
      return server;
    }

    override log(message = ''): void {
      out.push(message);
    }
  }

  const run = (args: string[]) => runCommandClass(TestRun, args);

  it('shows help with its flags', async () => {
    const { stdout } = await runCommand('backup run --help');

    expect(stdout).to.contain('--env');
  });

  it('requires --env, and an environment that declares backups', async () => {
    const config = writeBackupConfig(dir);

    expect(await failureOf(() => run(['--config', config]))).to.match(/env/i);
    expect(await failureOf(() => run(['--config', config, '--env', 'dev']))).to.contain('environments.dev.backups');
    expect(server.calls).to.have.length(0);
  });

  it('fails for a provider other than coolify', async () => {
    const message = await failureOf(() => run(['--config', writeBackupConfig(dir, 'azure'), '--env', 'prod']));

    expect(message).to.contain('coolify');
  });

  it('prints the id of the new copy', async () => {
    server.answers.set('run', ok(`dumping the database\nCOPY=${COPY_ID}\n`));

    await run(['--config', writeBackupConfig(dir), '--env', 'prod']);

    expect(out.join('\n')).to.contain(COPY_ID);
    expect(server.scripts[0].argv.slice(-2)).to.deep.equal(['run', 'demo.prod']);
  });

  it('exits non-zero, naming the failed step, when the job fails', async () => {
    server.answers.set('run', { exitCode: 1, stderr: 'catalyst-backup: upload failed\n', stdout: '' });

    const message = await failureOf(() => run(['--config', writeBackupConfig(dir), '--env', 'prod']));

    expect(message).to.contain('upload failed');
  });

  it('says the copy is complete and the retention failed when only the retention failed', async () => {
    server.answers.set('run', {
      exitCode: 1,
      stderr: 'catalyst-backup: retention failed\n',
      stdout: `uploading the copy\nCOPY=${COPY_ID}\napplying the retention\n`,
    });

    const message = await failureOf(() => run(['--config', writeBackupConfig(dir), '--env', 'prod']));

    expect(message).to.contain(`copy ${COPY_ID} of prod is complete`);
    expect(message).to.contain('retention failed');
  });

  it('says a backup is in progress when the lock is held', async () => {
    server.answers.set('run', { exitCode: 75, stderr: '', stdout: '' });

    const message = await failureOf(() => run(['--config', writeBackupConfig(dir), '--env', 'prod']));

    expect(message).to.contain('in progress');
  });

  it('reads no destination secret from the environment', async () => {
    server.answers.set('run', ok(`COPY=${COPY_ID}\n`));
    const config = writeBackupConfig(dir);

    const reads = await envReadsDuring(() => run(['--config', config, '--env', 'prod']));

    expect(reads.filter((name) => name.startsWith('CATALYST_BACKUP_'))).to.deep.equal([]);
  });
});
