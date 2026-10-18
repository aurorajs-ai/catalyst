import { expect } from 'chai';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { GithubCiCdAdapter } from '../../src/deploy/adapters/github-cicd.adapter.js';
import { OpenSshRemoteShellAdapter } from '../../src/deploy/adapters/openssh-remote-shell.adapter.js';
import { childEnvironment, CLI_SECRET_ENV_VARS } from '../../src/deploy/domain/child-env.js';
import { decryptToString, executeSops } from '../../src/deploy/domain/sops.js';

const SECRETS = {
  CATALYST_COOLIFY_ADMIN_PASSWORD: 'admin-secret-value',
  CATALYST_GHCR_TOKEN: 'ghcr-secret-value',
  CATALYST_SUDO_PASSWORD: 'sudo-secret-value',
  IONOS_API_KEY: 'ionos-secret-value',
};

describe('the environment of the processes the CLI spawns', () => {
  let tempDir: string;
  let envFile: string;
  const saved = new Map<string, string | undefined>();

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'child-env-'));
    envFile = join(tempDir, 'env.txt');
    for (const [name, value] of Object.entries({ ...SECRETS, GH_TOKEN: 'gh-own-input' })) {
      saved.set(name, process.env[name]);
      process.env[name] = value;
    }
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
    for (const [name, value] of saved) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  });

  /** A fake binary that dumps its environment, so the real spawn path is exercised. */
  function fakeBinary(name: string, output = ''): string {
    const path = join(tempDir, name);
    writeFileSync(path, `#!/bin/sh\nenv > '${envFile}'\nprintf '%s' '${output}'\n`);
    chmodSync(path, 0o755);
    return path;
  }

  function expectNoCliSecret(): void {
    const spawned = readFileSync(envFile, 'utf8');
    expect(spawned).to.include('PATH=');
    for (const name of Object.keys(SECRETS)) {
      expect(spawned, name).to.not.include(name);
    }

    expect(spawned).to.not.include('secret-value');
  }

  it('declares the four secrets the CLI reads from its environment', () => {
    expect(CLI_SECRET_ENV_VARS).to.include.members(Object.keys(SECRETS));
  });

  it('keeps the backup secrets out of any child environment', () => {
    const backupSecrets = [
      'CATALYST_BACKUP_S3_ACCESS_KEY',
      'CATALYST_BACKUP_S3_SECRET_KEY',
      'CATALYST_BACKUP_AZURE_KEY',
      'CATALYST_BACKUP_SFTP_PASSWORD',
      'CATALYST_BACKUP_FTPS_PASSWORD',
      'CATALYST_BACKUP_ENCRYPTION_PASSWORD',
    ];
    const source = Object.fromEntries([...backupSecrets.map((name) => [name, 'x']), ['PATH', '/bin']]);

    expect(Object.keys(childEnvironment({}, source))).to.deep.equal(['PATH']);
  });

  it('builds an environment without them and keeps the documented inputs of a tool', () => {
    const env = childEnvironment({ SOPS_AGE_KEY_FILE: '/keys/age.txt' }, { ...SECRETS, GH_TOKEN: 'x', PATH: '/bin' });

    expect(Object.keys(env).sort()).to.deep.equal(['GH_TOKEN', 'PATH', 'SOPS_AGE_KEY_FILE']);
  });

  it('keeps them out of ssh and scp', async () => {
    const adapter = new OpenSshRemoteShellAdapter({ scpBinary: fakeBinary('scp'), sshBinary: fakeBinary('ssh') });
    const target = { host: '203.0.113.10', port: 22, privateKeyPath: '/k', user: 'root' };

    await adapter.run({ argv: ['true'], target, timeoutMs: 5000 });
    expectNoCliSecret();
    await adapter.upload({ localDir: '/a', remoteDir: '/tmp/x', target });
    expectNoCliSecret();
  });

  it('keeps them out of gh, which still gets its own GH_TOKEN', async () => {
    const savedPath = process.env.PATH;
    fakeBinary('gh', '[]');
    process.env.PATH = `${tempDir}:${savedPath}`;

    try {
      await new GithubCiCdAdapter({ info() {} } as never).listSecretNames({ repo: 'org/demo' });
    } finally {
      process.env.PATH = savedPath;
    }

    expectNoCliSecret();
    expect(readFileSync(envFile, 'utf8')).to.include('GH_TOKEN=gh-own-input');
  });

  it('keeps them out of sops, which still gets SOPS_AGE_KEY_FILE', () => {
    const encrypted = join(tempDir, '.env.prod.enc');
    const key = join(tempDir, 'age.txt');
    writeFileSync(encrypted, 'x');
    writeFileSync(key, 'x');
    const seen: Array<Record<string, string | undefined>> = [];

    decryptToString({ file: encrypted, keyFile: key, runner(_args, env) {
        seen.push(env);
        return '';
      },
    });
    const previous = process.cwd();
    process.chdir(tempDir);
    try {
      executeSops({ environment: 'prod', keyFile: key, operation: 'decrypt', runner(_args, env) {
          seen.push(env);
        },
      });
    } finally {
      process.chdir(previous);
    }

    expect(seen).to.have.length.greaterThan(0);
    for (const env of seen) {
      for (const name of Object.keys(SECRETS)) {
        expect(env, name).to.not.have.property(name);
      }

      expect(env.SOPS_AGE_KEY_FILE).to.equal(key);
    }
  });
});
