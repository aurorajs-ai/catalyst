/**
 * Behavior contract of `./module-definitions-sidecar.mjs`: a bounded context ships the top-level
 * `blueprint/<bc>/*.module.yaml` files verbatim and nothing else, a bounded context without any ships
 * no folder, and every publish replaces its sidecar folder. Every test runs the REAL function on a
 * tmp tree.
 *
 * Runner: `node --test scripts/packager/lib/module-definitions-sidecar.test.mjs` (or `pnpm test:packager`).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { MODULE_DEFINITIONS_SOURCE_GLOB, writeModuleDefinitionsSidecar } from './module-definitions-sidecar.mjs';

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'module-definitions-sidecar-'));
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

describe('writeModuleDefinitionsSidecar', () => {
  it('copies every top-level *.module.yaml of the bounded context byte-identical', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'blueprint');
    const outRoot = path.join(root, 'out');
    const account = 'boundedContext: iam\nmodule: account\n# comentario con ñ\n\n\n';
    writeTree(sourceRoot, {
      'iam/account.module.yaml': account,
      'iam/role.module.yaml': 'module: role\n',
    });

    writeModuleDefinitionsSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), ['account.module.yaml', 'role.module.yaml']);
    assert.equal(fs.readFileSync(path.join(outRoot, 'iam/account.module.yaml'), 'utf8'), account);
  });

  it('ignores CONTEXT.md, business-rules, manual, .locks and any nested YAML', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'blueprint');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, {
      'iam/account.module.yaml': 'module: account\n',
      'iam/CONTEXT.md': '# iam\n',
      'iam/processes.yaml': 'processes: []\n',
      'iam/business-rules/BR-IAM-001.md': '# rule\n',
      'iam/manual/es/account.md': '# manual\n',
      'iam/.locks/account-lock.json': '{}\n',
      'iam/nested/other.module.yaml': 'module: other\n',
    });

    writeModuleDefinitionsSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), ['account.module.yaml']);
  });

  it('removes a stale file left in the sidecar folder by an earlier run', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'blueprint');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/account.module.yaml': 'module: account\n' });
    writeTree(outRoot, { 'iam/removed.module.yaml': 'module: removed\n' });

    writeModuleDefinitionsSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), ['account.module.yaml']);
  });

  it('writes no folder for a bounded context without module definitions', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'blueprint');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/CONTEXT.md': '# iam\n' });
    writeTree(outRoot, { 'iam/stale.module.yaml': 'module: stale\n' });

    writeModuleDefinitionsSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'iam')), false);
  });

  it('exposes the source glob the drift workflow lists', () => {
    assert.equal(MODULE_DEFINITIONS_SOURCE_GLOB, 'blueprint/*/*.module.yaml');
  });
});
