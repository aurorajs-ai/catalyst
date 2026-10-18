import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { LoggerPort } from '../../../src/deploy/ports/logger.port.js';
import type { RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.js';

import BackupList from '../../../src/commands/backup/list.js';
import {
  envReadsDuring,
  failureOf,
  ok,
  RecordingLogger,
  runCommandClass,
  ScriptServer,
  writeBackupConfig,
} from './support.js';

describe('backup list', () => {
  let dir: string;
  let server: ScriptServer;
  let out: string[];

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'backup-list-'));
    server = new ScriptServer();
    out = [];
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  class TestList extends BackupList {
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

  const list = (args: string[]) => runCommandClass(TestList, args);

  it('shows help with its flags', async () => {
    const { stdout } = await runCommand('backup list --help');

    expect(stdout).to.contain('--env');
    expect(stdout).to.contain('--config');
  });

  it('requires --env', async () => {
    const message = await failureOf(() => list(['--config', writeBackupConfig(dir)]));

    expect(message).to.match(/env/i);
    expect(server.calls).to.have.length(0);
  });

  it('fails for an environment without backups, naming the key', async () => {
    const message = await failureOf(() => list(['--config', writeBackupConfig(dir), '--env', 'dev']));

    expect(message).to.contain('environments.dev.backups');
    expect(server.calls).to.have.length(0);
  });

  it('fails for an unknown environment', async () => {
    const message = await failureOf(() => list(['--config', writeBackupConfig(dir), '--env', 'nope']));

    expect(message).to.contain('nope');
  });

  it('fails for a provider other than coolify', async () => {
    const message = await failureOf(() => list(['--config', writeBackupConfig(dir, 'plesk'), '--env', 'prod']));

    expect(message).to.contain('coolify');
    expect(server.calls).to.have.length(0);
  });

  it('prints the table: id, UTC date, size and contents, in the order the script gives', async () => {
    server.answers.set(
      'list',
      ok('cccccccccc\t20261017T030005Z\t1048576\tdb+files\nbbbbbbbbbb\t20261016T030004Z\t512\tfiles\n'),
    );

    await list(['--config', writeBackupConfig(dir), '--env', 'prod']);

    const text = out.join('\n');
    expect(text).to.match(/ID\s+DATE \(UTC\)\s+SIZE\s+CONTENTS/);
    expect(text).to.match(/cccccccccc\s+2026-10-17 03:00:05\s+1\.0 MiB\s+db\+files/);
    expect(text).to.match(/bbbbbbbbbb\s+2026-10-16 03:00:04\s+512 B\s+files/);
    expect(text.indexOf('cccccccccc')).to.be.lessThan(text.indexOf('bbbbbbbbbb'));
    expect(server.scripts[0].argv.slice(-2)).to.deep.equal(['list', 'demo.prod']);
  });

  it('says there are no copies when the script lists none', async () => {
    await list(['--config', writeBackupConfig(dir), '--env', 'prod']);

    expect(out.join('\n')).to.contain('No copies');
  });

  it('reads no destination secret from the environment', async () => {
    const config = writeBackupConfig(dir);

    const reads = await envReadsDuring(() => list(['--config', config, '--env', 'prod']));

    expect(reads.filter((name) => name.startsWith('CATALYST_BACKUP_'))).to.deep.equal([]);
  });
});
