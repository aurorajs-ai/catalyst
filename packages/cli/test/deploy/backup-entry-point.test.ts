import { expect } from 'chai';

import {
  assertCopyId,
  BACKUP_SCRIPT_PATH,
  BACKUP_SUBCOMMANDS,
  backupExitError,
  buildBackupArgv,
  COPY_ID_ALPHABET,
  isCopyId,
  parseConfigureResult,
  parseCopyList,
  parseLastSuccess,
  parseRunCopyId,
} from '../../src/deploy/domain/backup-entry-point.ts';
import { renderEnvironmentSettings } from '../../src/deploy/domain/backup-settings.ts';

const ID = 'abcdefghjk';

describe('the backup entry point', () => {
  describe('renderEnvironmentSettings', () => {
    const volumes = 'abc123-uploads-public:uploads-public abc123-uploads-private:uploads-private';
    const postgres = { database: 'prod_db', user: 'prod_user', uuid: 'pg456' };

    it('renders the fixed keys of a files copy, with no database key', () => {
      const text = renderEnvironmentSettings({
        backendUuid: 'abc123',
        contents: 'files',
        retentionDays: 30,
      });

      expect(text).to.equal(
        `CONTENTS=files\nBACKEND_UUID=abc123\nRETENTION_DAYS=30\nVOLUMES=${volumes}\n`,
      );
    });

    it('holds no encryption key: the mode is the remote type of the destination configuration', () => {
      const text = renderEnvironmentSettings({ backendUuid: 'abc123', contents: 'files', retentionDays: 30 });

      expect(text).to.not.match(/ENCRYPTED/i);
    });

    it('adds the three POSTGRES keys, in order, with db+files', () => {
      const text = renderEnvironmentSettings({
        backendUuid: 'abc123',
        contents: 'db+files',
        postgres,
        retentionDays: 7,
      });

      expect(text).to.equal(
        `CONTENTS=db+files\nBACKEND_UUID=abc123\nPOSTGRES_UUID=pg456\nPOSTGRES_DB=prod_db\nPOSTGRES_USER=prod_user\nRETENTION_DAYS=7\nVOLUMES=${volumes}\n`,
      );
    });

    const base = { backendUuid: 'abc123', contents: 'files', retentionDays: 30 } as const;
    const invalid: Array<[string, () => unknown]> = [
      ['a backend uuid with a newline', () => renderEnvironmentSettings({ ...base, backendUuid: 'abc\nCONTENTS=db+files' })],
      ['an uppercase backend uuid', () => renderEnvironmentSettings({ ...base, backendUuid: 'ABC' })],
      ['an empty backend uuid', () => renderEnvironmentSettings({ ...base, backendUuid: '' })],
      [
        'a postgres uuid with a shell character',
        () => renderEnvironmentSettings({ ...base, contents: 'db+files', postgres: { ...postgres, uuid: 'pg;rm' } }),
      ],
      [
        'a database name with a dash',
        () => renderEnvironmentSettings({ ...base, contents: 'db+files', postgres: { ...postgres, database: 'my-db' } }),
      ],
      [
        'a database user with a newline',
        () => renderEnvironmentSettings({ ...base, contents: 'db+files', postgres: { ...postgres, user: 'u\nx' } }),
      ],
      ['a retention of 0', () => renderEnvironmentSettings({ ...base, retentionDays: 0 })],
      ['a fractional retention', () => renderEnvironmentSettings({ ...base, retentionDays: 1.5 })],
    ];

    for (const [label, action] of invalid) {
      it(`rejects ${label}`, () => {
        expect(action).to.throw();
      });
    }
  });

  describe('the copy id', () => {
    it('uses the 31-symbol alphabet', () => {
      expect(COPY_ID_ALPHABET).to.equal('23456789abcdefghjkmnpqrstuvwxyz');
      expect(COPY_ID_ALPHABET).to.have.length(31);
    });

    it('accepts ten symbols of the alphabet', () => {
      expect(isCopyId(ID)).to.equal(true);
      expect(isCopyId('2345678923')).to.equal(true);
    });

    const malformed = ['', 'abcdefghj', 'abcdefghjkm', 'abcdefghj0', 'abcdefghjo', 'abcdefghjl', 'abcdefghji', 'abcdefghj1', 'ABCDEFGHJK', 'abcdefghj-', `${ID}\n`, ` ${ID}`];
    for (const value of malformed) {
      it(`rejects ${JSON.stringify(value)}`, () => {
        expect(isCopyId(value)).to.equal(false);
        expect(() => {
          assertCopyId(value);
        }).to.throw('copy id');
      });
    }
  });

  describe('buildBackupArgv', () => {
    it('is the script path, the subcommand and the identity', () => {
      expect(buildBackupArgv({ subcommand: 'run', subject: 'shop.prod' })).to.deep.equal([BACKUP_SCRIPT_PATH, 'run', 'shop.prod']);
      expect(BACKUP_SCRIPT_PATH).to.equal('/usr/local/lib/catalyst/catalyst-backup');
    });

    it('adds the copy id to a restore', () => {
      expect(buildBackupArgv({ copyId: ID, subcommand: 'restore', subject: 'shop.prod' })).to.deep.equal([
        BACKUP_SCRIPT_PATH,
        'restore',
        'shop.prod',
        ID,
      ]);
    });

    it('takes a project name for configure-destination and an identity for the others', () => {
      expect(buildBackupArgv({ subcommand: 'configure-destination', subject: 'shop' })).to.deep.equal([
        BACKUP_SCRIPT_PATH,
        'configure-destination',
        'shop',
      ]);
      expect(() => buildBackupArgv({ subcommand: 'configure-destination', subject: 'shop.prod' })).to.throw('project');

      for (const subcommand of ['configure-environment', 'last', 'list', 'run'] as const) {
        expect(() => buildBackupArgv({ subcommand, subject: 'shop' })).to.throw('identity');
      }
    });

    it('allows exactly the six subcommands of the script', () => {
      expect([...BACKUP_SUBCOMMANDS].sort()).to.deep.equal(['configure-destination', 'configure-environment', 'last', 'list', 'restore', 'run']);
      expect(() => buildBackupArgv({ subcommand: 'purge' as never, subject: 'shop.prod' })).to.throw('subcommand');
    });

    it('rejects an identity with a shell character or a leading dash', () => {
      for (const subject of ['shop.prod; id', '-shop.prod', 'shop.prod\nx', 'Shop.prod', '']) {
        expect(() => buildBackupArgv({ subcommand: 'run', subject })).to.throw();
      }
    });

    it('requires a valid copy id for restore and none for the other subcommands', () => {
      expect(() => buildBackupArgv({ subcommand: 'restore', subject: 'shop.prod' })).to.throw('copy id');
      expect(() => buildBackupArgv({ copyId: 'nope', subcommand: 'restore', subject: 'shop.prod' })).to.throw('copy id');
      expect(() => buildBackupArgv({ copyId: ID, subcommand: 'run', subject: 'shop.prod' })).to.throw('copy id');
    });
  });

  describe('parseCopyList', () => {
    it('parses id, UTC date, bytes and contents, keeping the script order', () => {
      const copies = parseCopyList(
        `${ID}\t20261017T030005Z\t1048576\tdb+files\n2345678923\t20261016T030004Z\t512\tfiles\n`,
      );

      expect(copies).to.deep.equal([
        { bytes: 1_048_576, contents: 'db+files', date: new Date('2026-10-17T03:00:05Z'), id: ID },
        { bytes: 512, contents: 'files', date: new Date('2026-10-16T03:00:04Z'), id: '2345678923' },
      ]);
    });

    it('returns no copies for an empty output', () => {
      expect(parseCopyList('')).to.deep.equal([]);
      expect(parseCopyList('\n')).to.deep.equal([]);
    });

    for (const line of [`${ID}\t20261017T030005Z\t10`, `bad\t20261017T030005Z\t10\tfiles`, `${ID}\tyesterday\t10\tfiles`, `${ID}\t20261017T030005Z\tten\tfiles`, `${ID}\t20261017T030005Z\t10\tdb`]) {
      it(`rejects the line ${JSON.stringify(line)}`, () => {
        expect(() => parseCopyList(`${line}\n`)).to.throw('backup script');
      });
    }
  });

  describe('parseLastSuccess', () => {
    it('is undefined for never', () => {
      expect(parseLastSuccess('never\n')).to.equal(undefined);
    });

    it('parses the timestamp and the id', () => {
      expect(parseLastSuccess(`20261017T030112Z ${ID}\n`)).to.deep.equal({
        date: new Date('2026-10-17T03:01:12Z'),
        id: ID,
      });
    });

    it('rejects anything else', () => {
      expect(() => parseLastSuccess('')).to.throw('backup script');
      expect(() => parseLastSuccess(`20261017T030112Z bad\n`)).to.throw('backup script');
    });
  });

  describe('parseRunCopyId', () => {
    it('reads the id of the COPY= marker among the step lines', () => {
      expect(parseRunCopyId(`dump ok\nupload ok\nCOPY=${ID}\n`)).to.equal(ID);
    });

    it('fails without the marker or with a malformed id', () => {
      expect(() => parseRunCopyId('dump ok\n')).to.throw('backup script');
      expect(() => parseRunCopyId('COPY=bad\n')).to.throw('backup script');
    });
  });

  describe('parseConfigureResult', () => {
    it('reads WRITTEN and UNCHANGED from the last line', () => {
      expect(parseConfigureResult('WRITTEN\n')).to.equal('WRITTEN');
      expect(parseConfigureResult('note\nUNCHANGED\n')).to.equal('UNCHANGED');
    });

    it('fails on anything else', () => {
      expect(() => parseConfigureResult('')).to.throw('backup script');
      expect(() => parseConfigureResult('OK\n')).to.throw('backup script');
    });
  });

  describe('backupExitError', () => {
    const context = { copyId: ID, environment: 'prod', host: '203.0.113.10' };

    it('maps 3 to not set up, naming the environment, the host and the provision command', () => {
      const { message } = backupExitError(3, { ...context, stderr: '' });

      expect(message).to.include('prod');
      expect(message).to.include('203.0.113.10');
      expect(message).to.include('catalyst provision');
    });

    it('maps 4 to an unknown copy, naming the id', () => {
      expect(backupExitError(4, { ...context, stderr: '' }).message).to.include(`no complete copy ${ID}`);
    });

    it('maps 75 to a run in progress', () => {
      expect(backupExitError(75, { ...context, stderr: '' }).message).to.include('in progress');
    });

    it('reports the last stderr line for any other code', () => {
      const { message } = backupExitError(1, { ...context, stderr: 'step one\nrestore: the database import failed\n\n' });

      expect(message).to.include('restore: the database import failed');
      expect(message).to.not.include('step one');
    });

    it('says the copy is complete when the COPY= marker was printed before the failure, naming the retention', () => {
      const { message } = backupExitError(1, {
        ...context,
        stderr: 'catalyst-backup: retention failed\n',
        stdout: `uploading the copy\nCOPY=${ID}\napplying the retention\n`,
      });

      expect(message).to.include(`copy ${ID} of prod is complete`);
      expect(message).to.include('retention failed');
    });

    it('does not claim a complete copy without the marker', () => {
      const { message } = backupExitError(1, { ...context, stderr: 'catalyst-backup: upload failed\n', stdout: 'uploading the copy\n' });

      expect(message).to.not.include('complete');
      expect(message).to.include('upload failed');
    });

    it('bounds the stderr line and states the code when stderr is empty', () => {
      expect(backupExitError(1, { ...context, stderr: 'x'.repeat(1000) }).message.length).to.be.lessThan(500);
      expect(backupExitError(2, { ...context, stderr: '' }).message).to.include('exit code 2');
    });
  });
});
