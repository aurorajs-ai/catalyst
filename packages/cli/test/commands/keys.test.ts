import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
});
