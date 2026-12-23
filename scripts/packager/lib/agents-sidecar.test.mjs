import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { AGENTS_SOURCE_GLOB, writeAgentsSidecar } from './agents-sidecar.mjs';

const makeTmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'agents-sidecar-'));

function writeTree(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

const listFiles = (dir) => fs.readdirSync(dir, { recursive: true }).sort();

describe('writeAgentsSidecar', () => {
  it('copies every agents/*.agent of the bounded context byte-identical, and nothing else', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'blueprint');
    const outRoot = path.join(root, 'out');
    const agent = '---\nmajor: 1\n---\n# comentario con ñ\n\n\n';
    writeTree(sourceRoot, {
      'iam/agents/triage.agent': agent,
      'iam/agents/summary.agent': 'major: 1\n',
      'iam/agents/notes.md': '# notes\n',
      'iam/agents/nested/other.agent': 'major: 1\n',
      'iam/stray.agent': 'major: 1\n',
    });

    writeAgentsSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.deepEqual(listFiles(path.join(outRoot, 'iam')), ['summary.agent', 'triage.agent']);
    assert.equal(fs.readFileSync(path.join(outRoot, 'iam/triage.agent'), 'utf8'), agent);
  });

  it('removes what an earlier run left, and writes no folder without agents', () => {
    const root = makeTmpDir();
    const sourceRoot = path.join(root, 'blueprint');
    const outRoot = path.join(root, 'out');
    writeTree(sourceRoot, { 'iam/CONTEXT.md': '# iam\n' });
    writeTree(outRoot, { 'iam/removed.agent': 'major: 1\n' });

    writeAgentsSidecar({ boundedContext: 'iam', sourceRoot, outRoot });

    assert.equal(fs.existsSync(path.join(outRoot, 'iam')), false);
  });

  it('exposes the source glob the drift workflow lists', () => {
    assert.equal(AGENTS_SOURCE_GLOB, 'blueprint/*/agents/*.agent');
  });
});
