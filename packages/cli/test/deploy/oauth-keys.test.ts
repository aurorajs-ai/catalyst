import { expect } from 'chai';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readOrGenerateOauthKeys } from '../../src/deploy/domain/oauth-keys.js';

describe('readOrGenerateOauthKeys', () => {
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

  it('writes the generated private key readable by its owner only', () => {
    const keys = readOrGenerateOauthKeys(dir);

    expect(keys.generated).to.equal(true);
    expect(statSync(join(dir, 'oauth-private.key')).mode.toString(8).slice(-3)).to.equal('600');
  });

  it('reads an existing pair without generating or rewriting it', () => {
    const first = readOrGenerateOauthKeys(dir);
    const second = readOrGenerateOauthKeys(dir);

    expect(second.generated).to.equal(false);
    expect(second.privateKey).to.equal(first.privateKey);
  });
});
