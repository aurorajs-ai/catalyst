/**
 * Behavior contract of `./manual-sidecar.mjs`: a bounded context ships its `cliter/<bc>/manual/`
 * tree verbatim (every `<lang>/*.md`), a bounded context without that directory ships nothing, and
 * every publish replaces its sidecar folder. Every test runs the REAL function on a tmp tree.
 *
 * Runner: `node --test scripts/packager/lib/manual-sidecar.test.mjs` (or `pnpm test:packager`).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { writeManualSidecar } from './manual-sidecar.mjs';

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'manual-sidecar-'));
}

function writeTree(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

function listFiles(dir, base = dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.join(dir, entry.name), base)
        : [path.relative(base, path.join(dir, entry.name))],
    )
    .sort();
}

function readAll(dir) {
  return listFiles(dir).map((file) => [file, fs.readFileSync(path.join(dir, file), 'utf8')]);
}

describe('writeManualSidecar', () => {
  it('copies every <lang>/*.md of the bounded context byte-identical', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    const account = '---\ntitle: Cuentas\n---\n\n## Sección con ñ y acentos\n\n\n';
    writeTree(sourceRoot, {
      'iam/manual/es/account.md': account,
      'iam/manual/es/role.md': '# Roles\n',
      'iam/manual/en/account.md': '# Accounts\n',
    });

    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), [
      'en/account.md',
      'es/account.md',
      'es/role.md',
    ]);
    assert.equal(fs.readFileSync(path.join(outRoot, 'iam', 'es', 'account.md'), 'utf8'), account);
  });

  it('keeps a releases.md verbatim: the packager adds no exclusion of its own', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/manual/es/releases.md': '# Releases\n' });

    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), ['es/releases.md']);
  });

  it('creates no folder for a bounded context without a manual directory', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'queue-manager/CONTEXT.md': '# context' });

    writeManualSidecar({ boundedContext: 'queue-manager', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'queue-manager')), false);
  });

  it('removes a file of a previous run that the source no longer has', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/manual/es/account.md': 'one' });
    writeTree(outRoot, { 'iam/es/deleted.md': 'stale', 'iam/fr/old.md': 'stale' });

    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), ['es/account.md']);
  });

  it('removes the folder of a bounded context whose manual directory disappeared', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    fs.mkdirSync(sourceRoot, { recursive: true });
    writeTree(outRoot, { 'iam/es/account.md': 'stale' });

    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'iam')), false);
  });

  it('leaves the folder of another bounded context alone', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/manual/es/account.md': 'one' });
    writeTree(outRoot, { 'tools/es/kv.md': 'other' });

    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'tools')), ['es/kv.md']);
  });

  it('is idempotent: a second run yields the same tree and bytes', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/manual/es/account.md': 'one\n', 'iam/manual/en/account.md': 'uno\n' });

    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });
    const first = readAll(path.join(outRoot, 'iam'));
    writeManualSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(readAll(path.join(outRoot, 'iam')), first);
  });
});
