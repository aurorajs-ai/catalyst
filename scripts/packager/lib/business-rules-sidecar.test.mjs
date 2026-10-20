/**
 * Behavior contract of `./business-rules-sidecar.mjs`: a bounded context ships exactly the `*.md`
 * files of its own `cliter/<bc>/business-rules/` directory, byte-identical, and every publish
 * replaces its sidecar folder. Every test runs the REAL function on a tmp tree.
 *
 * Runner: `node --test scripts/packager/lib/business-rules-sidecar.test.mjs` (or `pnpm test:packager`).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { writeBusinessRulesSidecar } from './business-rules-sidecar.mjs';

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'business-rules-sidecar-'));
}

function writeTree(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

describe('writeBusinessRulesSidecar', () => {
  it('copies every *.md of the bounded context byte-identical, and nothing else', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    const account = '---\nid: BR-IAM-ACCOUNT-001\n---\n\nRegla con acentos: año, ñ.\n\n\n';
    writeTree(sourceRoot, {
      'iam/business-rules/account.md': account,
      'iam/business-rules/role.md': '---\nid: BR-IAM-ROLE-001\n---\n',
      'iam/business-rules/notes.txt': 'not a rule file',
    });

    writeBusinessRulesSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(fs.readdirSync(path.join(outRoot, 'iam')).sort(), ['account.md', 'role.md']);
    assert.equal(fs.readFileSync(path.join(outRoot, 'iam', 'account.md'), 'utf8'), account);
  });

  it('creates no folder for a bounded context without a business-rules directory', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'queue-manager/CONTEXT.md': '# context' });

    writeBusinessRulesSidecar({ boundedContext: 'queue-manager', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'queue-manager')), false);
  });

  it('removes a file of a previous run that the source no longer has', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/business-rules/account.md': 'one' });
    writeTree(outRoot, { 'iam/deleted-rule.md': 'stale' });

    writeBusinessRulesSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(fs.readdirSync(path.join(outRoot, 'iam')), ['account.md']);
  });

  it('removes the folder of a bounded context whose rules directory disappeared', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    fs.mkdirSync(sourceRoot, { recursive: true });
    writeTree(outRoot, { 'iam/account.md': 'stale' });

    writeBusinessRulesSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'iam')), false);
  });

  it('selects by directory: a rule naming another bounded context in its frontmatter adds nothing there', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'cliter');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, {
      'iam/business-rules/account.md': '---\nbounded_contexts: [iam, o-auth]\n---\n',
      'o-auth/business-rules/client.md': '---\nbounded_contexts: [o-auth]\n---\n',
    });

    writeBusinessRulesSidecar({ boundedContext: 'iam', sourceRoot, outRoot });
    writeBusinessRulesSidecar({ boundedContext: 'o-auth', sourceRoot, outRoot });

    assert.deepEqual(fs.readdirSync(path.join(outRoot, 'iam')), ['account.md']);
    assert.deepEqual(fs.readdirSync(path.join(outRoot, 'o-auth')), ['client.md']);
  });
});
