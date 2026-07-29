/**
 * Tests for the skip-existing semantics of `copyDirRecursive`.
 *
 * Coverage:
 * 1. force=false (default): a pre-existing destination file keeps its ORIGINAL
 *    content and is returned in the skipped list; a new file IS copied.
 * 2. force=true: a pre-existing destination file is OVERWRITTEN with the
 *    source content and the skipped list is empty.
 *
 * Uses a real temp-dir tree so that the fs assertions are trustworthy.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { copyDirRecursive } from '../../../src/generator/handlers/handler-utils.js';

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

describe('copyDirRecursive — skip-existing semantics', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-copy-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    fs.mkdirSync(tempDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('force=false (default)', () => {
    it('copies a new file when the destination does not exist yet', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      const skipped = copyDirRecursive(src, dest);

      const content = fs.readFileSync(join(dest, 'file-a.ts'), 'utf8');
      expect(content).to.equal('// src-a');
      expect(skipped).to.not.include(join(dest, 'file-a.ts'));
    });

    it('SKIPS a pre-existing file and keeps its original content', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      // Pre-create dest with a DIFFERENT "user customized" content.
      fs.mkdirSync(dest, { recursive: true });
      fs.writeFileSync(join(dest, 'file-a.ts'), '// user-customized');

      const skipped = copyDirRecursive(src, dest);

      // The file must still contain the user's version.
      const content = fs.readFileSync(join(dest, 'file-a.ts'), 'utf8');
      expect(content, 'pre-existing file must not be overwritten').to.equal('// user-customized');

      // The skipped list must include the destination path.
      expect(skipped).to.include(join(dest, 'file-a.ts'));
    });

    it('copies a NEW file and skips ONLY pre-existing files in the same directory', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      // Only pre-create file-a (not file-b).
      fs.mkdirSync(dest, { recursive: true });
      fs.writeFileSync(join(dest, 'file-a.ts'), '// user-customized-a');

      const skipped = copyDirRecursive(src, dest);

      // file-a must be preserved.
      expect(fs.readFileSync(join(dest, 'file-a.ts'), 'utf8')).to.equal('// user-customized-a');

      // file-b must have been copied (it was not pre-existing).
      expect(fs.readFileSync(join(dest, 'file-b.ts'), 'utf8')).to.equal('// src-b');

      // Skipped list has exactly file-a.
      expect(skipped).to.include(join(dest, 'file-a.ts'));
      expect(skipped).to.not.include(join(dest, 'file-b.ts'));
    });

    it('aggregates skipped files from sub-directories', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      // Pre-create the nested file.
      fs.mkdirSync(join(dest, 'subdir'), { recursive: true });
      fs.writeFileSync(join(dest, 'subdir', 'file-c.ts'), '// user-c');

      const skipped = copyDirRecursive(src, dest);

      expect(fs.readFileSync(join(dest, 'subdir', 'file-c.ts'), 'utf8')).to.equal('// user-c');
      expect(skipped).to.include(join(dest, 'subdir', 'file-c.ts'));
    });

    it('returns an empty array when no files are skipped', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      const skipped = copyDirRecursive(src, dest);

      expect(skipped).to.be.an('array').that.is.empty;
    });
  });

  describe('force=true', () => {
    it('OVERWRITES a pre-existing file with the source content', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      // Pre-create dest with user content.
      fs.mkdirSync(dest, { recursive: true });
      fs.writeFileSync(join(dest, 'file-a.ts'), '// user-customized');

      const skipped = copyDirRecursive(src, dest, true);

      // The file must now contain the SOURCE content.
      const content = fs.readFileSync(join(dest, 'file-a.ts'), 'utf8');
      expect(content, 'force=true must overwrite the existing file').to.equal('// src-a');

      // Nothing should be skipped.
      expect(skipped, 'skipped list must be empty when force=true').to.be.empty;
    });

    it('copies new files normally when force=true', () => {
      const src = join(tempDir, 'src');
      const dest = join(tempDir, 'dest');
      buildSrcTree(src);

      const skipped = copyDirRecursive(src, dest, true);

      expect(fs.readFileSync(join(dest, 'file-a.ts'), 'utf8')).to.equal('// src-a');
      expect(fs.readFileSync(join(dest, 'file-b.ts'), 'utf8')).to.equal('// src-b');
      expect(skipped).to.be.empty;
    });
  });
});
