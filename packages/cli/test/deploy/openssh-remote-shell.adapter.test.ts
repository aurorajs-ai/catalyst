import { expect } from 'chai';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { OpenSshRemoteShellAdapter } from '../../src/deploy/adapters/openssh-remote-shell.adapter.ts';

const TARGET = {
  host: '203.0.113.10',
  port: 22,
  privateKeyPath: '/home/dev/.ssh/project.pem',
  user: 'root',
};

describe('OpenSshRemoteShellAdapter', () => {
  let tempDir: string;
  let argsFile: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'ssh-adapter-'));
    argsFile = join(tempDir, 'args.txt');
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  /** A stand-in for the ssh/scp binary, so the real spawn path is exercised. */
  function fakeBinary(body: string): string {
    const path = join(tempDir, 'fake-ssh');
    writeFileSync(path, `#!/bin/sh\nprintf '%s\\n' "$@" > '${argsFile}'\n${body}\n`);
    chmodSync(path, 0o755);
    return path;
  }

  it('delivers stdin to the process and closes it, keeping it out of the arguments', async () => {
    const adapter = new OpenSshRemoteShellAdapter({
      sshBinary: fakeBinary('cat'),
    });

    const result = await adapter.run({
      argv: ['sudo', '-S', 'true'],
      stdin: 'S3cret-pass\n{"k":"v"}',
      target: TARGET,
      timeoutMs: 5000,
    });

    expect(result.stdout).to.equal('S3cret-pass\n{"k":"v"}');
    expect(result.exitCode).to.equal(0);
    expect(readFileSync(argsFile, 'utf8')).to.not.include('S3cret');
  });

  it('spawns ssh and scp without the secret environment variables', async () => {
    const envFile = join(tempDir, 'env.txt');
    const names = ['CATALYST_SUDO_PASSWORD', 'CATALYST_COOLIFY_ADMIN_PASSWORD'];
    const saved = names.map((name) => process.env[name]);
    process.env.CATALYST_SUDO_PASSWORD = 'sudo-secret-value';
    process.env.CATALYST_COOLIFY_ADMIN_PASSWORD = 'admin-secret-value';

    try {
      const adapter = new OpenSshRemoteShellAdapter({
        scpBinary: fakeBinary(`env > '${envFile}'`),
        sshBinary: fakeBinary(`env > '${envFile}'`),
      });

      await adapter.run({ argv: ['true'], target: TARGET, timeoutMs: 5000 });
      const sshEnv = readFileSync(envFile, 'utf8');
      await adapter.upload({ localDir: '/a', remoteDir: '/tmp/x', target: TARGET });
      const scpEnv = readFileSync(envFile, 'utf8');

      for (const spawned of [sshEnv, scpEnv]) {
        expect(spawned).to.include('PATH=');
        expect(spawned).to.not.include('CATALYST_SUDO_PASSWORD');
        expect(spawned).to.not.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
        expect(spawned).to.not.include('secret-value');
      }
    } finally {
      for (const [index, name] of names.entries()) {
        if (saved[index] === undefined) {
          delete process.env[name];
        } else {
          process.env[name] = saved[index];
        }
      }
    }
  });

  it('resolves with the exit code and stderr of a failing remote command', async () => {
    const adapter = new OpenSshRemoteShellAdapter({
      sshBinary: fakeBinary('echo "E: boom" >&2; exit 100'),
    });

    const result = await adapter.run({ argv: ['false'], target: TARGET, timeoutMs: 5000 });

    expect(result.exitCode).to.equal(100);
    expect(result.stderr).to.include('E: boom');
  });

  it('throws an error that suggests ssh-add when the key is rejected', async () => {
    const adapter = new OpenSshRemoteShellAdapter({
      sshBinary: fakeBinary('echo "root@203.0.113.10: Permission denied (publickey)." >&2; exit 255'),
    });

    let message = '';
    try {
      await adapter.run({ argv: ['true'], target: TARGET, timeoutMs: 5000 });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.include('ssh-add /home/dev/.ssh/project.pem');
  });

  it('kills the process and rejects when the timeout expires', async () => {
    const adapter = new OpenSshRemoteShellAdapter({
      sshBinary: fakeBinary('sleep 5'),
    });

    let message = '';
    try {
      await adapter.run({ argv: ['true'], target: TARGET, timeoutMs: 100 });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.include('timed out');
  });

  it('rejects an upload when scp fails', async () => {
    const adapter = new OpenSshRemoteShellAdapter({
      scpBinary: fakeBinary('echo "scp: no such dir" >&2; exit 1'),
    });

    let message = '';
    try {
      await adapter.upload({ localDir: '/a', remoteDir: '/tmp/x', target: TARGET });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.include('no such dir');
  });
});
