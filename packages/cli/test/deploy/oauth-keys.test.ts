import { expect } from 'chai';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readOauthSource } from '../../src/deploy/domain/oauth-keys.js';

describe('readOauthSource', () => {
  let dir: string;
  let keys: string;
  let previousUmask: number;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'oauth-keys-'));
    keys = join(dir, '.keys');
    mkdirSync(keys);
    // The usual umask: the default file mode would be 0644.
    previousUmask = process.umask(0o022);
  });

  afterEach(() => {
    process.umask(previousUmask);
    rmSync(dir, { force: true, recursive: true });
  });

  it('reads an existing pair as it is', () => {
    writeFileSync(join(keys, 'oauth-private.quality.key'), 'PRIV');
    writeFileSync(join(keys, 'oauth-public.quality.key'), 'PUB');

    expect(readOauthSource(dir, 'quality')).to.deep.equal({ privateKey: 'PRIV', publicKey: 'PUB' });
  });

  it('writes nothing while the pair is missing, and names both paths', () => {
    const source = readOauthSource(dir, 'quality');

    expect('missing' in source && source.missing.paths).to.deep.equal([
      join(keys, 'oauth-private.quality.key'),
      join(keys, 'oauth-public.quality.key'),
    ]);
    expect(existsSync(join(keys, 'oauth-private.quality.key'))).to.equal(false);
    expect(existsSync(join(keys, 'oauth-public.quality.key'))).to.equal(false);
  });

  it('treats a lone file as a missing pair and keeps it untouched', () => {
    writeFileSync(join(keys, 'oauth-private.quality.key'), 'PRIV');

    const source = readOauthSource(dir, 'quality');

    expect('missing' in source).to.equal(true);
    expect(readFileSync(join(keys, 'oauth-private.quality.key'), 'utf8')).to.equal('PRIV');
  });

  it('generates and writes the pair only when asked, the private key readable by its owner only', () => {
    const source = readOauthSource(dir, 'quality');
    if (!('missing' in source)) throw new Error('expected a missing pair');

    const pair = source.missing.generate();

    expect(statSync(join(keys, 'oauth-private.quality.key')).mode.toString(8).slice(-3)).to.equal('600');
    expect(readFileSync(join(keys, 'oauth-private.quality.key'), 'utf8')).to.equal(pair.privateKey);
    expect(readFileSync(join(keys, 'oauth-public.quality.key'), 'utf8')).to.equal(pair.publicKey);
    expect(pair.privateKey).to.include('BEGIN RSA PRIVATE KEY');
  });

  it('reads the pair of its own environment when several share the directory', () => {
    for (const environment of ['development', 'quality']) {
      writeFileSync(join(keys, `oauth-private.${environment}.key`), `PRIV-${environment}`);
      writeFileSync(join(keys, `oauth-public.${environment}.key`), `PUB-${environment}`);
    }

    expect(readOauthSource(dir, 'development')).to.deep.equal({
      privateKey: 'PRIV-development',
      publicKey: 'PUB-development',
    });
    expect(readOauthSource(dir, 'quality')).to.deep.equal({ privateKey: 'PRIV-quality', publicKey: 'PUB-quality' });
  });

  it('ignores the pair of another environment and the pair without a suffix', () => {
    for (const name of ['oauth-private.development.key', 'oauth-public.development.key', 'oauth-private.key', 'oauth-public.key']) {
      writeFileSync(join(keys, name), 'OTHER');
    }

    const source = readOauthSource(dir, 'quality');

    expect('missing' in source && source.missing.paths).to.deep.equal([
      join(keys, 'oauth-private.quality.key'),
      join(keys, 'oauth-public.quality.key'),
    ]);
  });

  it('generates a different pair for each environment sharing the directory', () => {
    const development = readOauthSource(dir, 'development');
    const quality = readOauthSource(dir, 'quality');
    if (!('missing' in development) || !('missing' in quality)) throw new Error('expected a missing pair');

    const a = development.missing.generate();
    const b = quality.missing.generate();

    expect(b.privateKey).to.not.equal(a.privateKey);
    expect(readOauthSource(dir, 'development')).to.deep.equal(a);
    expect(readOauthSource(dir, 'quality')).to.deep.equal(b);
  });

  it('never overwrites a lone file: generate throws and the file keeps its content', () => {
    writeFileSync(join(keys, 'oauth-private.quality.key'), 'PRIV');
    const source = readOauthSource(dir, 'quality');
    if (!('missing' in source)) throw new Error('expected a missing pair');

    expect(() => source.missing.generate()).to.throw(/EEXIST/);
    expect(readFileSync(join(keys, 'oauth-private.quality.key'), 'utf8')).to.equal('PRIV');
    expect(existsSync(join(keys, 'oauth-public.quality.key'))).to.equal(false);
  });

  it('never writes a private key beside a lone public key it does not match', () => {
    writeFileSync(join(keys, 'oauth-public.quality.key'), 'PUB');
    const source = readOauthSource(dir, 'quality');
    if (!('missing' in source)) throw new Error('expected a missing pair');

    expect(() => source.missing.generate()).to.throw(/EEXIST/);
    expect(existsSync(join(keys, 'oauth-private.quality.key'))).to.equal(false);
    expect(readFileSync(join(keys, 'oauth-public.quality.key'), 'utf8')).to.equal('PUB');
  });

  it('names only the missing file when the other one exists', () => {
    writeFileSync(join(keys, 'oauth-private.quality.key'), 'PRIV');
    const source = readOauthSource(dir, 'quality');

    expect('missing' in source && source.missing.paths).to.deep.equal([join(keys, 'oauth-public.quality.key')]);
  });

  it('ignores a pair of the environment left in the back.dir itself, outside .keys', () => {
    writeFileSync(join(dir, 'oauth-private.quality.key'), 'PRIV');
    writeFileSync(join(dir, 'oauth-public.quality.key'), 'PUB');

    const source = readOauthSource(dir, 'quality');

    expect('missing' in source && source.missing.paths).to.deep.equal([
      join(keys, 'oauth-private.quality.key'),
      join(keys, 'oauth-public.quality.key'),
    ]);
  });

  it('creates the .keys folder when it generates the first pair', () => {
    rmSync(keys, { force: true, recursive: true });
    const source = readOauthSource(dir, 'quality');
    if (!('missing' in source)) throw new Error('expected a missing pair');

    const pair = source.missing.generate();

    expect(readFileSync(join(keys, 'oauth-private.quality.key'), 'utf8')).to.equal(pair.privateKey);
    expect(readFileSync(join(keys, 'oauth-public.quality.key'), 'utf8')).to.equal(pair.publicKey);
  });
});
