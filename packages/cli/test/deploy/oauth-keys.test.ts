import { expect } from 'chai';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readOauthSource } from '../../src/deploy/domain/oauth-keys.js';

describe('readOauthSource', () => {
  let dir: string;
  let previousUmask: number;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'oauth-keys-'));
    // The usual umask: the default file mode would be 0644.
    previousUmask = process.umask(0o022);
  });

  afterEach(() => {
    process.umask(previousUmask);
    rmSync(dir, { force: true, recursive: true });
  });

  it('reads an existing pair as it is', () => {
    writeFileSync(join(dir, 'oauth-private.key'), 'PRIV');
    writeFileSync(join(dir, 'oauth-public.key'), 'PUB');

    expect(readOauthSource(dir)).to.deep.equal({ privateKey: 'PRIV', publicKey: 'PUB' });
  });

  it('writes nothing while the pair is missing, and names both paths', () => {
    const source = readOauthSource(dir);

    expect('missing' in source && source.missing.paths).to.deep.equal([
      join(dir, 'oauth-private.key'),
      join(dir, 'oauth-public.key'),
    ]);
    expect(existsSync(join(dir, 'oauth-private.key'))).to.equal(false);
    expect(existsSync(join(dir, 'oauth-public.key'))).to.equal(false);
  });

  it('treats a lone file as a missing pair and keeps it untouched', () => {
    writeFileSync(join(dir, 'oauth-private.key'), 'PRIV');

    const source = readOauthSource(dir);

    expect('missing' in source).to.equal(true);
    expect(readFileSync(join(dir, 'oauth-private.key'), 'utf8')).to.equal('PRIV');
  });

  it('generates and writes the pair only when asked, the private key readable by its owner only', () => {
    const source = readOauthSource(dir);
    if (!('missing' in source)) throw new Error('expected a missing pair');

    const pair = source.missing.generate();

    expect(statSync(join(dir, 'oauth-private.key')).mode.toString(8).slice(-3)).to.equal('600');
    expect(readFileSync(join(dir, 'oauth-private.key'), 'utf8')).to.equal(pair.privateKey);
    expect(readFileSync(join(dir, 'oauth-public.key'), 'utf8')).to.equal(pair.publicKey);
    expect(pair.privateKey).to.include('BEGIN RSA PRIVATE KEY');
  });

  it('hands the same pair to every environment sharing the directory', () => {
    const first = readOauthSource(dir);
    const second = readOauthSource(dir);
    if (!('missing' in first) || !('missing' in second)) throw new Error('expected a missing pair');

    const a = first.missing.generate();
    const b = second.missing.generate();

    expect(b).to.deep.equal(a);
    expect(readFileSync(join(dir, 'oauth-private.key'), 'utf8')).to.equal(a.privateKey);
    expect(readFileSync(join(dir, 'oauth-public.key'), 'utf8')).to.equal(a.publicKey);
  });

  it('never overwrites a lone file: generate throws and the file keeps its content', () => {
    writeFileSync(join(dir, 'oauth-private.key'), 'PRIV');
    const source = readOauthSource(dir);
    if (!('missing' in source)) throw new Error('expected a missing pair');

    expect(() => source.missing.generate()).to.throw(/EEXIST/);
    expect(readFileSync(join(dir, 'oauth-private.key'), 'utf8')).to.equal('PRIV');
    expect(existsSync(join(dir, 'oauth-public.key'))).to.equal(false);
  });

  it('never writes a private key beside a lone public key it does not match', () => {
    writeFileSync(join(dir, 'oauth-public.key'), 'PUB');
    const source = readOauthSource(dir);
    if (!('missing' in source)) throw new Error('expected a missing pair');

    expect(() => source.missing.generate()).to.throw(/EEXIST/);
    expect(existsSync(join(dir, 'oauth-private.key'))).to.equal(false);
    expect(readFileSync(join(dir, 'oauth-public.key'), 'utf8')).to.equal('PUB');
  });

  it('names only the missing file when the other one exists', () => {
    writeFileSync(join(dir, 'oauth-private.key'), 'PRIV');
    const source = readOauthSource(dir);

    expect('missing' in source && source.missing.paths).to.deep.equal([join(dir, 'oauth-public.key')]);
  });
});
