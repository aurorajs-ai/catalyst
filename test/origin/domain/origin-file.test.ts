import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

import {
  discoverOrigins,
  isOriginPath,
  toCurrentPath,
  toOriginPath,
} from '../../../src/origin/domain/origin-file.js';

describe('origin-file — pure helpers', () => {
  describe('toOriginPath / toCurrentPath round-trip', () => {
    it('inserts .origin before the final extension for .ts', () => {
      expect(toOriginPath('foo.ts')).to.equal('foo.origin.ts');
      expect(toCurrentPath('foo.origin.ts')).to.equal('foo.ts');
    });

    it('handles multi-segment names like *.module.ts', () => {
      expect(toOriginPath('bar.module.ts')).to.equal('bar.module.origin.ts');
      expect(toCurrentPath('bar.module.origin.ts')).to.equal('bar.module.ts');
    });

    it('handles .html and .graphql extensions', () => {
      expect(toOriginPath('a.component.html')).to.equal(
        'a.component.origin.html',
      );
      expect(toOriginPath('schema.graphql')).to.equal('schema.origin.graphql');
    });

    it('leaves paths without an extension unchanged', () => {
      expect(toOriginPath('Makefile')).to.equal('Makefile');
    });

    it('preserves directory segments untouched', () => {
      expect(toOriginPath('a/b/c/foo.ts')).to.equal('a/b/c/foo.origin.ts');
      expect(toCurrentPath('a/b/c/foo.origin.ts')).to.equal('a/b/c/foo.ts');
    });
  });

  describe('isOriginPath', () => {
    it('detects standard origin paths', () => {
      expect(isOriginPath('foo.origin.ts')).to.equal(true);
      expect(isOriginPath('a/b/foo.origin.html')).to.equal(true);
    });

    it('rejects non-origin paths', () => {
      expect(isOriginPath('foo.ts')).to.equal(false);
      expect(isOriginPath('foo.module.ts')).to.equal(false);
      expect(isOriginPath('plain')).to.equal(false);
    });
  });

  describe('discoverOrigins', () => {
    let root: string;

    beforeEach(() => {
      root = fs.mkdtempSync(path.join(tmpdir(), 'origin-discover-'));
    });

    afterEach(() => {
      fs.rmSync(root, { force: true, recursive: true });
    });

    it('returns empty array when no origins exist', () => {
      fs.writeFileSync(path.join(root, 'plain.ts'), 'x', 'utf8');
      expect(discoverOrigins(root, root)).to.deep.equal([]);
    });

    it('walks a directory recursively and finds .origin files', () => {
      fs.mkdirSync(path.join(root, 'a/b'), { recursive: true });
      fs.writeFileSync(path.join(root, 'foo.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'foo.origin.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'a/b/bar.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'a/b/bar.origin.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'a/b/c.ts'), '', 'utf8'); // no origin

      const result = discoverOrigins(root, root);
      expect(result).to.have.lengthOf(2);
      const paths = result.map((e) => e.current).sort();
      // discoverOrigins returns paths relative to baseDir via path.relative,
      // which uses the platform's native separator (path.sep) — expect that,
      // not a hardcoded POSIX slash.
      expect(paths).to.deep.equal([path.join('a', 'b', 'bar.ts'), 'foo.ts']);
    });

    it('returns paths relative to baseDir', () => {
      fs.writeFileSync(path.join(root, 'foo.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'foo.origin.ts'), '', 'utf8');
      const result = discoverOrigins(root, root);
      expect(result[0].current).to.equal('foo.ts');
      expect(result[0].origin).to.equal('foo.origin.ts');
    });

    it('accepts a current file pathspec and finds its origin', () => {
      fs.writeFileSync(path.join(root, 'foo.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'foo.origin.ts'), '', 'utf8');
      const result = discoverOrigins(path.join(root, 'foo.ts'), root);
      expect(result).to.have.lengthOf(1);
      expect(result[0].current).to.equal('foo.ts');
    });

    it('accepts a .origin pathspec and normalises to the current file', () => {
      fs.writeFileSync(path.join(root, 'foo.ts'), '', 'utf8');
      fs.writeFileSync(path.join(root, 'foo.origin.ts'), '', 'utf8');
      const result = discoverOrigins(
        path.join(root, 'foo.origin.ts'),
        root,
      );
      expect(result).to.have.lengthOf(1);
      expect(result[0].current).to.equal('foo.ts');
    });

    it('returns empty when a file pathspec has no companion origin', () => {
      fs.writeFileSync(path.join(root, 'foo.ts'), '', 'utf8');
      const result = discoverOrigins(path.join(root, 'foo.ts'), root);
      expect(result).to.deep.equal([]);
    });

    it('returns empty for a non-existent pathspec without throwing', () => {
      const result = discoverOrigins(path.join(root, 'nope'), root);
      expect(result).to.deep.equal([]);
    });
  });
});
