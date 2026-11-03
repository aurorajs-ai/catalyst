/**
 * Behavior contract of `./bc-file-sidecars.mjs`: a bounded context ships its `CONTEXT.md` and its
 * `processes.yaml` verbatim, each under its own sidecar folder; a file the bounded context does not
 * have ships nothing; every publish replaces the sidecar files. Every test runs the REAL function
 * on a tmp tree, with a `processes.yaml` fixture because the repository has none yet.
 *
 * Runner: `node --test scripts/packager/lib/bc-file-sidecars.test.mjs` (or `pnpm test:packager`).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { BC_FILE_SIDECARS, writeBcFileSidecars } from './bc-file-sidecars.mjs';

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bc-file-sidecars-'));
}

function writeTree(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

function setup(sourceFiles, outFiles = {}) {
  const root = makeTmpDir();
  const sourceRoot = path.join(root, 'cliter');
  const outRoot = path.join(root, 'out');
  fs.mkdirSync(sourceRoot, { recursive: true });
  writeTree(sourceRoot, sourceFiles);
  writeTree(outRoot, outFiles);
  return { sourceRoot, outRoot };
}

describe('BC_FILE_SIDECARS', () => {
  it('declares CONTEXT.md and processes.yaml', () => {
    assert.deepEqual(
      BC_FILE_SIDECARS.map(({ file, folder }) => [file, folder]),
      [
        ['CONTEXT.md', 'context'],
        ['processes.yaml', 'processes'],
      ],
    );
  });
});

describe('writeBcFileSidecars', () => {
  it('copies CONTEXT.md and processes.yaml byte-identical into their sidecar folders', () => {
    const context = '# Contexto de IAM\n\nTexto con ñ y acentos\n\n\n';
    const processes = 'processes:\n  - id: PRC-IAM-001\n    name: Alta de cuenta\n';
    const { sourceRoot, outRoot } = setup({
      'iam/CONTEXT.md': context,
      'iam/processes.yaml': processes,
    });

    writeBcFileSidecars({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.readFileSync(path.join(outRoot, 'context', 'iam', 'CONTEXT.md'), 'utf8'), context);
    assert.equal(
      fs.readFileSync(path.join(outRoot, 'processes', 'iam', 'processes.yaml'), 'utf8'),
      processes,
    );
  });

  it('publishes nothing for a file the bounded context does not have', () => {
    const { sourceRoot, outRoot } = setup({ 'iam/CONTEXT.md': '# context' });

    writeBcFileSidecars({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'context', 'iam', 'CONTEXT.md')), true);
    assert.equal(fs.existsSync(path.join(outRoot, 'processes', 'iam')), false);
  });

  it('creates no folder for a bounded context with neither file', () => {
    const { sourceRoot, outRoot } = setup({ 'queue-manager/manual/es/a.md': '# a' });

    writeBcFileSidecars({ boundedContext: 'queue-manager', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'context', 'queue-manager')), false);
    assert.equal(fs.existsSync(path.join(outRoot, 'processes', 'queue-manager')), false);
  });

  it('removes the files of a previous run that the source no longer has', () => {
    const { sourceRoot, outRoot } = setup(
      { 'iam/CONTEXT.md': 'one' },
      { 'context/iam/OLD.md': 'stale', 'processes/iam/processes.yaml': 'stale' },
    );

    writeBcFileSidecars({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(fs.readdirSync(path.join(outRoot, 'context', 'iam')), ['CONTEXT.md']);
    assert.equal(fs.existsSync(path.join(outRoot, 'processes', 'iam')), false);
  });

  it('leaves the folders of another bounded context alone', () => {
    const { sourceRoot, outRoot } = setup(
      { 'iam/CONTEXT.md': 'one' },
      { 'context/tools/CONTEXT.md': 'other', 'processes/tools/processes.yaml': 'other' },
    );

    writeBcFileSidecars({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.readFileSync(path.join(outRoot, 'context', 'tools', 'CONTEXT.md'), 'utf8'), 'other');
    assert.equal(
      fs.readFileSync(path.join(outRoot, 'processes', 'tools', 'processes.yaml'), 'utf8'),
      'other',
    );
  });

  it('is idempotent: a second run yields the same bytes', () => {
    const { sourceRoot, outRoot } = setup({
      'iam/CONTEXT.md': 'one\n',
      'iam/processes.yaml': 'processes: []\n',
    });

    writeBcFileSidecars({ boundedContext: 'iam', sourceRoot, outRoot });
    const read = () => [
      fs.readFileSync(path.join(outRoot, 'context', 'iam', 'CONTEXT.md'), 'utf8'),
      fs.readFileSync(path.join(outRoot, 'processes', 'iam', 'processes.yaml'), 'utf8'),
    ];
    const first = read();
    writeBcFileSidecars({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(read(), first);
  });
});
