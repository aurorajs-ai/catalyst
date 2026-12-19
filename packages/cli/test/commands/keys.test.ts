import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readOauthSource } from '../../src/deploy/domain/oauth-keys.ts';

describe('keys', () => {
  it('generates RSA key pair files in the default backend/.keys directory', async () => {
    const originalCwd = process.cwd();
    const workDir = mkdtempSync(join(tmpdir(), 'catalyst-keys-'));

    try {
      process.chdir(workDir);
      const { stdout } = await runCommand('keys');
      expect(stdout).to.contain('Private key saved in');

      const keysDir = join(workDir, 'backend', '.keys');
      const privatePath = join(keysDir, 'oauth-private.key');
      const publicPath = join(keysDir, 'oauth-public.key');
      expect(existsSync(privatePath)).to.be.true;
      expect(existsSync(publicPath)).to.be.true;

      const privateKey = readFileSync(privatePath, 'utf8');
      const publicKey = readFileSync(publicPath, 'utf8');
      expect(privateKey).to.contain('-----BEGIN RSA PRIVATE KEY-----');
      expect(publicKey).to.contain('-----BEGIN RSA PUBLIC KEY-----');
    } finally {
      process.chdir(originalCwd);
      rmSync(workDir, { force: true, recursive: true });
    }
  });

  it('generates RSA key pair files in specified directory', async () => {
    const outDir = 'test/tmp-keys';

    try {
      const { stdout } = await runCommand(['keys', '--out', outDir]);
      expect(stdout).to.contain('Private key saved in');
      // The command resolves `--out` to an absolute path (`resolve()`), so on
      // Windows the printed path uses `\` — normalize before comparing
      // against the POSIX-style flag value.
      expect(stdout.split('\\').join('/')).to.contain(outDir);
      expect(existsSync(join(outDir, 'oauth-private.key'))).to.be.true;
      expect(existsSync(join(outDir, 'oauth-public.key'))).to.be.true;

      const privateKey = readFileSync(
        join(outDir, 'oauth-private.key'),
        'utf8',
      );
      const publicKey = readFileSync(join(outDir, 'oauth-public.key'), 'utf8');
      expect(privateKey).to.contain('-----BEGIN RSA PRIVATE KEY-----');
      expect(publicKey).to.contain('-----BEGIN RSA PUBLIC KEY-----');
    } finally {
      rmSync(outDir, { force: true, recursive: true });
    }
  });

  describe('--env', () => {
    const originalCwd = process.cwd();
    let workDir: string;

    beforeEach(() => {
      workDir = mkdtempSync(join(tmpdir(), 'catalyst-keys-env-'));
      mkdirSync(join(workDir, 'api'));
      writeFileSync(
        join(workDir, 'aurora.yaml'),
        [
          'project:',
          '  name: example',
          '  repo: example-org/example',
          'server:',
          '  host: 203.0.113.10',
          'environments:',
          '  development:',
          '    source: develop',
          '    back:',
          '      dir: api',
          '  quality:',
          '    source: main',
          '    back:',
          '      dir: api',
          '  prod:',
          '    source: main',
          '',
        ].join('\n'),
      );
      process.chdir(workDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      rmSync(workDir, { force: true, recursive: true });
    });

    it('writes the pair provision reads for that environment, in the .keys folder of its back.dir', async () => {
      const { error } = await runCommand(['keys', '--env', 'quality']);

      expect(error).to.equal(undefined);
      expect(readdirSync('api/.keys').sort()).to.deep.equal(['oauth-private.quality.key', 'oauth-public.quality.key']);
      expect(statSync('api/.keys/oauth-private.quality.key').mode.toString(8).slice(-3)).to.equal('600');
      const source = readOauthSource('api', 'quality');
      expect('missing' in source).to.equal(false);
      expect(existsSync('backend')).to.equal(false);
    });

    it('resolves back.dir from the folder of aurora.yaml, not from the current one', async () => {
      process.chdir('api');

      const { error } = await runCommand(['keys', '--env', 'quality', '--config', '../aurora.yaml']);

      expect(error).to.equal(undefined);
      expect(readdirSync('.keys').sort()).to.deep.equal(['oauth-private.quality.key', 'oauth-public.quality.key']);
    });

    it('uses the default backend directory when the environment declares none', async () => {
      const { error } = await runCommand(['keys', '--env', 'prod']);

      expect(error).to.equal(undefined);
      expect(readdirSync('backend/.keys').sort()).to.deep.equal(['oauth-private.prod.key', 'oauth-public.prod.key']);
    });

    it('warns that uploading the pair replaces the one the environment already uses', async () => {
      const { stdout } = await runCommand(['keys', '--env', 'quality']);

      expect(stdout).to.match(/quality already uses another pair/);
    });

    it('never overwrites an existing pair', async () => {
      mkdirSync('api/.keys');
      writeFileSync('api/.keys/oauth-private.quality.key', 'PRIV');
      writeFileSync('api/.keys/oauth-public.quality.key', 'PUB');

      const { error } = await runCommand(['keys', '--env', 'quality']);

      expect(error?.message).to.include('oauth-private.quality.key').and.to.include('already exist');
      expect(readOauthSource('api', 'quality')).to.deep.equal({ privateKey: 'PRIV', publicKey: 'PUB' });
    });

    it('rejects an environment aurora.yaml does not declare', async () => {
      const { error } = await runCommand(['keys', '--env', 'qualty']);

      expect(error?.message).to.include('qualty');
      expect(readdirSync('api')).to.deep.equal([]);
    });

    it('rejects --out together with --env: provision reads only back.dir', async () => {
      const { error } = await runCommand(['keys', '--env', 'quality', '--out', 'elsewhere']);

      expect(error?.message).to.include('--out');
      expect(existsSync('elsewhere')).to.equal(false);
    });
  });
});
