import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { copyDirectoriesStartingWith } from './index.mjs';

function makeTree() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-dirs-'));
  const from = path.join(root, 'from');
  for (const dir of ['portal_one', 'portal_two', 'other_one']) {
    fs.mkdirSync(path.join(from, dir), { recursive: true });
    fs.writeFileSync(path.join(from, dir, 'index.sql'), dir);
  }
  fs.writeFileSync(path.join(from, 'portal_file.txt'), 'not a directory');
  return { from, root, to: path.join(root, 'to') };
}

describe('copyDirectoriesStartingWith', () => {
  it('copies, with their content, only the subdirectories whose name starts with the prefix', async () => {
    const { from, root, to } = makeTree();

    await copyDirectoriesStartingWith(from, to, 'portal_');

    assert.deepEqual(fs.readdirSync(to).sort(), ['portal_one', 'portal_two']);
    assert.equal(fs.readFileSync(path.join(to, 'portal_one', 'index.sql'), 'utf8'), 'portal_one');
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('copies nothing when no subdirectory matches', async () => {
    const { from, root, to } = makeTree();

    await copyDirectoriesStartingWith(from, to, 'absent_');

    assert.equal(fs.existsSync(to), false);
    fs.rmSync(root, { force: true, recursive: true });
  });
});
