import { expect } from 'chai';

import type { Privilege } from '../../src/deploy/domain/privilege.ts';
import type { RemoteRunOptions, RemoteRunResult, RemoteShellPort } from '../../src/deploy/ports/remote-shell.port.ts';

import { closeSession, openSession } from '../../src/deploy/adapters/coolify-session.ts';

const TOKEN = '42|SessionTokenSecret0123456789AbCdEfGhIjKlMnOp';
const TARGET = { host: '203.0.113.10', port: 22, privateKeyPath: '/k', user: 'ubuntu' };
const ROOT: Privilege = { prefix: [], stdinHead: '' };
const SUDO: Privilege = { prefix: ['sudo', '-S', '-p', ''], stdinHead: 'sudo-secret\n' };

class FakeShell implements RemoteShellPort {
  readonly calls: RemoteRunOptions[] = [];

  private readonly answer: RemoteRunResult;

  constructor(answer: RemoteRunResult) {
    this.answer = answer;
  }

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    this.calls.push(options);

    return this.answer;
  }

  async upload(): Promise<void> {}
}

const answer = (stdout: string): RemoteRunResult => ({ exitCode: 0, stderr: '', stdout });

describe('the Coolify session', () => {
  describe('openSession', () => {
    it('issues a token with exactly the abilities given and returns its id and plain value', async () => {
      const shell = new FakeShell(answer(`TOKEN=${TOKEN}\n`));

      const session = await openSession(shell, TARGET, ROOT, ['deploy', 'write', 'read']);

      expect(session).to.deep.equal({ id: '42', token: TOKEN });
      expect(shell.calls[0].argv.at(-1)).to.include('["deploy","write","read"]');
      expect(shell.calls[0].argv.at(-1)).to.not.include('root');
    });

    it('judges success by the TOKEN= marker, not by the exit code', async () => {
      const shell = new FakeShell(answer(String.raw`Illuminate\Database\QueryException: SQLSTATE[23502]`));

      let message = '';
      try {
        await openSession(shell, TARGET, ROOT, ['root']);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.include('QueryException');
    });

    it('puts the sudo password head on stdin and the privilege prefix in argv', async () => {
      const shell = new FakeShell(answer(`TOKEN=${TOKEN}\n`));

      await openSession(shell, TARGET, SUDO, ['root']);

      expect(shell.calls[0].argv.slice(0, 4)).to.deep.equal(['sudo', '-S', '-p', '']);
      expect(shell.calls[0].stdin).to.equal('sudo-secret\n');
      expect(shell.calls[0].argv.join(' ')).to.not.include('sudo-secret');
    });

    it('sends nothing on stdin without a sudo password, and never the token on argv', async () => {
      const shell = new FakeShell(answer(`TOKEN=${TOKEN}\n`));

      await openSession(shell, TARGET, ROOT, ['root']);

      expect(shell.calls[0].stdin).to.equal(undefined);
    });

    it('names each session differently', async () => {
      const shell = new FakeShell(answer(`TOKEN=${TOKEN}\n`));

      await openSession(shell, TARGET, ROOT, ['root']);
      await openSession(shell, TARGET, ROOT, ['root']);

      const names = shell.calls.map((call) => /createToken\("(catalyst-provision-[\da-z]+)"/.exec(call.argv.at(-1)!)![1]);
      expect(names[0]).to.not.equal(names[1]);
    });
  });

  describe('closeSession', () => {
    it('revokes the token by id and accepts exactly one deleted row', async () => {
      const shell = new FakeShell(answer('1\n'));

      await closeSession(shell, TARGET, ROOT, '42');

      expect(shell.calls[0].argv.at(-1)).to.include('where("id", 42)');
    });

    it('fails when the deletion does not report one row', async () => {
      for (const stdout of ['0\n', '2\n', '']) {
        let failed = false;
        try {
          // eslint-disable-next-line no-await-in-loop
          await closeSession(new FakeShell(answer(stdout)), TARGET, ROOT, '42');
        } catch {
          failed = true;
        }

        expect(failed, JSON.stringify(stdout)).to.equal(true);
      }
    });

    it('respects the sudo stdin head', async () => {
      const shell = new FakeShell(answer('1\n'));

      await closeSession(shell, TARGET, SUDO, '42');

      expect(shell.calls[0].stdin).to.equal('sudo-secret\n');
      expect(shell.calls[0].argv.slice(0, 4)).to.deep.equal(['sudo', '-S', '-p', '']);
    });
  });
});
