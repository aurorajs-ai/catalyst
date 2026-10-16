import { expect } from 'chai';

import type { LoggerPort, Spinner } from '../../src/deploy/ports/logger.port.js';

import {
  type GhRunner,
  GithubCiCdAdapter,
} from '../../src/deploy/adapters/github-cicd.adapter.js';

interface GhCall {
  args: string[];
  input: string | undefined;
}

const silentSpinner: Spinner = { fail() {}, succeed() {}, warn() {} };

function makeLogger(infos: string[] = []): LoggerPort {
  return {
    error() {},
    header() {},
    info(message) {
      infos.push(message);
    },
    logError() {},
    logFilePath: '/dev/null',
    step(text) {
      infos.push(text);
      return { ...silentSpinner, succeed(message) {
          infos.push(message);
        } };
    },
    success() {},
    warn() {},
  };
}

function recordingRunner(
  calls: GhCall[],
  output = '',
): GhRunner {
  return (args, input) => {
    calls.push({ args, input });
    return output;
  };
}

const forbiddenRunner: GhRunner = () => {
  throw Object.assign(new Error('Command failed'), {
    stderr: 'HTTP 403: Resource not accessible',
  });
};

const loggedOutRunner: GhRunner = () => {
  throw new Error('not logged in');
};

const PEM = '-----BEGIN OPENSSH PRIVATE KEY-----\nAAAA\n-----END OPENSSH PRIVATE KEY-----\n';

describe('GithubCiCdAdapter', () => {
  describe('setSecrets', () => {
    it('passes each value only on stdin, never in the arguments', async () => {
      const calls: GhCall[] = [];
      const adapter = new GithubCiCdAdapter(makeLogger(), recordingRunner(calls));

      await adapter.setSecrets({
        repo: 'org/repo',
        secrets: { PROD_DEPLOY_SSH_KEY: PEM, TOKEN: "it's a $secret" },
      });

      expect(calls).to.deep.equal([
        {
          args: ['secret', 'set', 'PROD_DEPLOY_SSH_KEY', '--repo', 'org/repo'],
          input: PEM,
        },
        {
          args: ['secret', 'set', 'TOKEN', '--repo', 'org/repo'],
          input: "it's a $secret",
        },
      ]);
      for (const call of calls) {
        expect(call.args).to.not.include('--body');
        expect(call.args.join(' ')).to.not.include('BEGIN OPENSSH');
        expect(call.args.join(' ')).to.not.include('a $secret');
      }
    });

    it('logs the names and never the values', async () => {
      const infos: string[] = [];
      const adapter = new GithubCiCdAdapter(
        makeLogger(infos),
        recordingRunner([]),
      );

      await adapter.setSecrets({ repo: 'o/r', secrets: { NAME: 'hunter2' } });

      expect(infos.join('\n')).to.include('NAME');
      expect(infos.join('\n')).to.not.include('hunter2');
    });

    it('keeps the Plesk call order: one gh call per secret, in object order', async () => {
      const calls: GhCall[] = [];
      const adapter = new GithubCiCdAdapter(makeLogger(), recordingRunner(calls));

      // eslint-disable-next-line perfectionist/sort-objects -- the order is what is asserted
      await adapter.setSecrets({ repo: 'o/r', secrets: { B: '2', A: '1' } });

      expect(calls.map((call) => call.args[2])).to.deep.equal(['B', 'A']);
    });

    it('does not put the value in the error when gh fails', async () => {
      const adapter = new GithubCiCdAdapter(makeLogger(), forbiddenRunner);
      let message = '';

      try {
        await adapter.setSecrets({ repo: 'o/r', secrets: { K: 'hunter2' } });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.equal('gh CLI error: HTTP 403: Resource not accessible');
    });
  });

  describe('log lines', () => {
    it('are English, name the secrets and variables and count them', async () => {
      const infos: string[] = [];
      const adapter = new GithubCiCdAdapter(makeLogger(infos), recordingRunner([]));

      await adapter.setSecrets({ repo: 'org/repo', secrets: { A: '1', B: '2' } });
      await adapter.setVariables({ repo: 'org/repo', variables: { X: 'v' } });

      expect(infos).to.deep.equal([
        'Setting GitHub secrets...',
        '  Secret: A',
        '  Secret: B',
        '2 secret(s) set in org/repo',
        'Setting GitHub variables...',
        '  Variable: X',
        '1 variable(s) set in org/repo',
      ]);
    });
  });

  describe('setVariables', () => {
    it('uses an argument array, so a value is never interpreted by a shell', async () => {
      const calls: GhCall[] = [];
      const adapter = new GithubCiCdAdapter(makeLogger(), recordingRunner(calls));
      const value = "[1.2.3.4]:2222 ssh-ed25519 AAAA'; rm -rf / #\n$(id)";

      await adapter.setVariables({
        repo: 'org/repo',
        variables: { PROD_DEPLOY_SSH_KNOWN_HOSTS: value },
      });

      expect(calls).to.deep.equal([
        {
          args: [
            'variable',
            'set',
            'PROD_DEPLOY_SSH_KNOWN_HOSTS',
            '--repo',
            'org/repo',
            '--body',
            value,
          ],
          input: undefined,
        },
      ]);
    });
  });

  describe('listSecretNames', () => {
    it('parses the names from gh --json output', async () => {
      const calls: GhCall[] = [];
      const adapter = new GithubCiCdAdapter(
        makeLogger(),
        recordingRunner(calls, '[{"name":"A"},{"name":"PROD_DEPLOY_SSH_KEY"}]'),
      );

      const names = await adapter.listSecretNames({ repo: 'org/repo' });

      expect(names).to.deep.equal(['A', 'PROD_DEPLOY_SSH_KEY']);
      expect(calls[0].args).to.deep.equal([
        'secret',
        'list',
        '--repo',
        'org/repo',
        '--json',
        'name',
      ]);
    });

    it('returns no names for an empty list', async () => {
      const adapter = new GithubCiCdAdapter(makeLogger(), recordingRunner([], '[]'));

      expect(await adapter.listSecretNames({ repo: 'o/r' })).to.deep.equal([]);
    });
  });

  describe('listVariables', () => {
    it('parses a name to value map from gh --json output', async () => {
      const calls: GhCall[] = [];
      const adapter = new GithubCiCdAdapter(
        makeLogger(),
        recordingRunner(
          calls,
          '[{"name":"PROD_DEPLOY_SSH_PORT","value":"22"},{"name":"X","value":"a b"}]',
        ),
      );

      const variables = await adapter.listVariables({ repo: 'org/repo' });

      expect(variables).to.deep.equal({ PROD_DEPLOY_SSH_PORT: '22', X: 'a b' });
      expect(calls[0].args).to.deep.equal([
        'variable',
        'list',
        '--repo',
        'org/repo',
        '--json',
        'name,value',
      ]);
    });
  });

  describe('verifyAuth', () => {
    it('runs gh auth status', async () => {
      const calls: GhCall[] = [];
      const adapter = new GithubCiCdAdapter(makeLogger(), recordingRunner(calls));

      await adapter.verifyAuth();

      expect(calls[0].args).to.deep.equal(['auth', 'status']);
    });

    it('explains how to log in when gh is not authenticated', async () => {
      const adapter = new GithubCiCdAdapter(makeLogger(), loggedOutRunner);
      let message = '';

      try {
        await adapter.verifyAuth();
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.equal('You are not authenticated in GitHub CLI.\nRun: gh auth login');
    });
  });
});
