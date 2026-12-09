/**
 * `catalyst new` writes the OAuth key pair of `catalyst keys` into `backend/.keys`, after the
 * scaffold commit: the keys must exist on disk and never enter `aurora/scaffold`. `pnpm` is a stub
 * on the PATH so the test spawns no install.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { newMonorepo } from '../../../src/generator/handlers/monorepo.handler.js';
import { writeOAuthKeyPair } from '../../../src/generator/handlers/oauth-key-pair.js';
import { clearGitIdentityEnv, git, setGitIdentityEnv } from './scaffold-fixtures.js';

describe('OAuth key pair', () => {
  describe('writeOAuthKeyPair', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-oauth-keys-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('writes an RSA 2048 pkcs1 pair, the private key readable by its owner only', () => {
    const { privatePath, publicPath } = writeOAuthKeyPair(join(tempDir, '.keys'));

    expect(privatePath).to.equal(join(tempDir, '.keys', 'oauth-private.key'));
    expect(publicPath).to.equal(join(tempDir, '.keys', 'oauth-public.key'));
    expect(fs.readFileSync(privatePath, 'utf8')).to.contain('BEGIN RSA PRIVATE KEY');
    expect(fs.readFileSync(publicPath, 'utf8')).to.contain('BEGIN RSA PUBLIC KEY');
    expect((fs.statSync(privatePath).mode % 0o1000).toString(8)).to.equal('600');
  });
  });

  describe('newMonorepo', () => {
  let tempDir: string;
  let originalPath: string | undefined;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-new-keys-'));
    const bin = join(tempDir, 'bin');
    fs.mkdirSync(bin);
    fs.writeFileSync(join(bin, 'pnpm'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    // `catalyst new` also creates the graph-holder task through the board CLI.
    fs.writeFileSync(join(bin, 'backlog'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    originalPath = process.env.PATH;
    process.env.PATH = `${bin}${delimiter}${originalPath}`;
    setGitIdentityEnv();
  });

  afterEach(() => {
    process.env.PATH = originalPath;
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('leaves the key pair on disk and out of the aurora/scaffold commit', async () => {
    const project = join(tempDir, 'app');

    await newMonorepo(project, {}, '2.1.0');

    expect(fs.existsSync(join(project, 'backend/.keys/oauth-private.key'))).to.equal(true);
    expect(fs.existsSync(join(project, 'backend/.keys/oauth-public.key'))).to.equal(true);
    const committed = git(project, 'ls-tree', '-r', '--name-only', 'aurora/scaffold').split('\n');
    expect(committed.filter((path) => path.includes('.keys'))).to.deep.equal([]);
    expect(git(project, 'check-ignore', 'backend/.keys/oauth-private.key')).to.equal(
      'backend/.keys/oauth-private.key',
    );
  }).timeout(120_000);
});
});
