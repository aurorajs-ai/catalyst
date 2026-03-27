import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { existsSync, readFileSync, rmSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

describe('keys', () => {
  afterEach(() => {
    for (const file of ['oauth-private.key', 'oauth-public.key']) {
      if (existsSync(file)) unlinkSync(file);
    }
  });

  it('generates RSA key pair files in current directory', async () => {
    const { stdout } = await runCommand('keys');
    expect(stdout).to.contain('Private key saved in');
    expect(existsSync('oauth-private.key')).to.be.true;
    expect(existsSync('oauth-public.key')).to.be.true;

    const privateKey = readFileSync('oauth-private.key', 'utf8');
    const publicKey = readFileSync('oauth-public.key', 'utf8');
    expect(privateKey).to.contain('-----BEGIN RSA PRIVATE KEY-----');
    expect(publicKey).to.contain('-----BEGIN RSA PUBLIC KEY-----');
  });

  it('generates RSA key pair files in specified directory', async () => {
    const outDir = 'test/tmp-keys';

    try {
      const { stdout } = await runCommand(['keys', '--out', outDir]);
      expect(stdout).to.contain('Private key saved in');
      expect(stdout).to.contain(outDir);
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
