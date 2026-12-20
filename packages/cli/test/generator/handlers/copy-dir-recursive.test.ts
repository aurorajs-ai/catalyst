/**
 * Tests for the overwrite semantics of `copyDirRecursive`: every file of the source tree is written
 * over whatever the destination holds, at any depth.
 *
 * Uses a real temp-dir tree so that the fs assertions are trustworthy.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { copyDirRecursive } from '../../../src/generator/handlers/handler-utils.ts';

/**
 * Builds a small src tree:
 *   <base>/file-a.ts    ("// src-a")
 *   <base>/file-b.ts    ("// src-b")
 *   <base>/subdir/file-c.ts  ("// src-c")
 */
function buildSrcTree(base: string): void {
  fs.mkdirSync(join(base, 'subdir'), { recursive: true });
  fs.writeFileSync(join(base, 'file-a.ts'), '// src-a');
  fs.writeFileSync(join(base, 'file-b.ts'), '// src-b');
  fs.writeFileSync(join(base, 'subdir', 'file-c.ts'), '// src-c');
}

describe('copyDirRecursive — overwrite semantics', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-copy-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    fs.mkdirSync(tempDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('copies every file, creating the destination and its sub-directories', () => {
    const src = join(tempDir, 'src');
    const dest = join(tempDir, 'dest');
    buildSrcTree(src);

    copyDirRecursive(src, dest);

    expect(fs.readFileSync(join(dest, 'file-a.ts'), 'utf8')).to.equal('// src-a');
    expect(fs.readFileSync(join(dest, 'file-b.ts'), 'utf8')).to.equal('// src-b');
    expect(fs.readFileSync(join(dest, 'subdir', 'file-c.ts'), 'utf8')).to.equal('// src-c');
  });

  it('overwrites a pre-existing file with the source content, at any depth', () => {
    const src = join(tempDir, 'src');
    const dest = join(tempDir, 'dest');
    buildSrcTree(src);

    fs.mkdirSync(join(dest, 'subdir'), { recursive: true });
    fs.writeFileSync(join(dest, 'file-a.ts'), '// user-customized');
    fs.writeFileSync(join(dest, 'subdir', 'file-c.ts'), '// user-c');

    copyDirRecursive(src, dest);

    expect(fs.readFileSync(join(dest, 'file-a.ts'), 'utf8')).to.equal('// src-a');
    expect(fs.readFileSync(join(dest, 'subdir', 'file-c.ts'), 'utf8')).to.equal('// src-c');
  });

  it('leaves destination files the source does not carry untouched', () => {
    const src = join(tempDir, 'src');
    const dest = join(tempDir, 'dest');
    buildSrcTree(src);

    fs.mkdirSync(dest, { recursive: true });
    fs.writeFileSync(join(dest, 'extra.ts'), '// extra');

    copyDirRecursive(src, dest);

    expect(fs.readFileSync(join(dest, 'extra.ts'), 'utf8')).to.equal('// extra');
  });
});
