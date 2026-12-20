import { expect } from 'chai';

import {
  buildScpArgs,
  buildSshInvocation,
  describeSshFailure,
  quoteRemoteArg,
} from '../../src/deploy/domain/ssh-args.ts';

const TARGET = {
  host: '203.0.113.10',
  port: 2222,
  privateKeyPath: '/home/dev/.ssh/project.pem',
  user: 'root',
};

const FIXED_OPTIONS = [
  'BatchMode=yes',
  'IdentitiesOnly=yes',
  'PreferredAuthentications=publickey',
  'PasswordAuthentication=no',
  'StrictHostKeyChecking=accept-new',
];

function optionValues(args: string[]): string[] {
  return args.flatMap((arg, index) => (args[index - 1] === '-o' ? [arg] : []));
}

describe('ssh arguments', () => {
describe('quoteRemoteArg', () => {
  it('leaves plain words untouched', () => {
    expect(quoteRemoteArg('/opt/catalyst/ansible/abc-123/bin/ansible-playbook')).to.equal(
      '/opt/catalyst/ansible/abc-123/bin/ansible-playbook',
    );
  });

  it('quotes spaces', () => {
    expect(quoteRemoteArg('a b')).to.equal("'a b'");
  });

  it('escapes embedded single quotes', () => {
    expect(quoteRemoteArg("it's")).to.equal(`'it'\\''s'`);
  });

  it('neutralizes double quotes, $ and ;', () => {
    expect(quoteRemoteArg('"$HOME"; rm -rf /')).to.equal(`'"$HOME"; rm -rf /'`);
  });

  it('keeps an empty argument as an empty quoted word', () => {
    expect(quoteRemoteArg('')).to.equal("''");
  });

  it('neutralizes command substitution and newlines', () => {
    expect(quoteRemoteArg('$(id)\n`id`')).to.equal("'$(id)\n`id`'");
  });
});

describe('buildSshInvocation', () => {
  it('forces non-interactive, publickey-only authentication', () => {
    const { args } = buildSshInvocation({ argv: ['true'], target: TARGET });

    expect(optionValues(args)).to.include.members(FIXED_OPTIONS);
  });

  it('selects the key and the port', () => {
    const { args } = buildSshInvocation({ argv: ['true'], target: TARGET });

    expect(args[args.indexOf('-i') + 1]).to.equal(TARGET.privateKeyPath);
    expect(args[args.indexOf('-p') + 1]).to.equal('2222');
  });

  it('puts the destination before one joined, quoted remote command', () => {
    const { args } = buildSshInvocation({
      argv: ['sh', '-c', 'echo "a b"; id'],
      target: TARGET,
    });

    expect(args.slice(-3)).to.deep.equal([
      '--',
      'root@203.0.113.10',
      `sh -c 'echo "a b"; id'`,
    ]);
  });

  it('never places stdin content in the argument list', () => {
    const secret = 'S3cret!pass word';
    const invocation = buildSshInvocation({
      argv: ['sudo', '-S', '-p', '', 'true'],
      stdin: `${secret}\n`,
      target: TARGET,
    });

    expect(invocation.stdin).to.equal(`${secret}\n`);
    expect(invocation.args.join('\n')).to.not.include('S3cret');
  });

  it('runs the system ssh client', () => {
    expect(buildSshInvocation({ argv: ['true'], target: TARGET }).command).to.equal('ssh');
  });
});

describe('buildScpArgs', () => {
  it('copies recursively with the same fixed options, using the scp port flag', () => {
    const args = buildScpArgs({
      localDir: '/pkg/ansible/coolify-server/.',
      remoteDir: '/tmp/tmp.AbC123',
      target: TARGET,
    });

    expect(optionValues(args)).to.include.members(FIXED_OPTIONS);
    expect(args).to.include('-r');
    expect(args[args.indexOf('-P') + 1]).to.equal('2222');
    expect(args[args.indexOf('-i') + 1]).to.equal(TARGET.privateKeyPath);
    expect(args.slice(-3)).to.deep.equal([
      '--',
      '/pkg/ansible/coolify-server/.',
      'root@203.0.113.10:/tmp/tmp.AbC123',
    ]);
  });

  it('brackets an IPv6 host, which scp would otherwise read as host:path', () => {
    const args = buildScpArgs({
      localDir: '/pkg/ansible/coolify-server/.',
      remoteDir: '/tmp/tmp.AbC123',
      target: { ...TARGET, host: '2001:db8::1' },
    });

    expect(args.at(-1)).to.equal('root@[2001:db8::1]:/tmp/tmp.AbC123');
  });
});

describe('describeSshFailure', () => {
  it('maps a changed host key to an explicit refusal', () => {
    const message = describeSshFailure(
      '@@@ WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED! @@@\nHost key verification failed.',
      TARGET,
    );

    expect(message).to.include('host key');
    expect(message).to.include('203.0.113.10');
  });

  it('maps a rejected key to a hint that suggests ssh-add', () => {
    const message = describeSshFailure(
      'root@203.0.113.10: Permission denied (publickey).',
      TARGET,
    );

    expect(message).to.include('ssh-add /home/dev/.ssh/project.pem');
  });

  it('returns undefined for stderr that is not a connection failure', () => {
    expect(describeSshFailure('E: Unable to locate package foo', TARGET)).to.equal(undefined);
  });
});
});
