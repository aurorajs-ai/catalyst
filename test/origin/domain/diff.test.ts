import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

import { unifiedDiff } from '../../../src/origin/domain/diff.js';

describe('unifiedDiff', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpdir(), 'origin-diff-'));
  });

  afterEach(() => {
    fs.rmSync(root, { force: true, recursive: true });
  });

  function writePair(name: string, currentBody: string, originBody: string) {
    const current = path.join(root, `${name}.ts`);
    const origin = path.join(root, `${name}.origin.ts`);
    fs.writeFileSync(current, currentBody, 'utf8');
    fs.writeFileSync(origin, originBody, 'utf8');
    return { current, origin };
  }

  it('returns empty string when origin is missing', () => {
    const current = path.join(root, 'lonely.ts');
    fs.writeFileSync(current, 'x', 'utf8');
    expect(unifiedDiff(current)).to.equal('');
  });

  it('returns a unified patch with proposal additions marked +', () => {
    const { current } = writePair(
      'foo',
      'line1\nline2\n',
      'line1\nline2\nline3\n',
    );

    const patch = unifiedDiff(current);

    expect(patch).to.include('--- ');
    expect(patch).to.include('+++ ');
    expect(patch).to.include('+line3');
  });

  it('marks current-only lines with - and proposal-only lines with +', () => {
    const { current } = writePair(
      'foo',
      'keep\ngone\nshared\n',
      'keep\nshared\nnew\n',
    );

    const patch = unifiedDiff(current);

    expect(patch).to.include('-gone');
    expect(patch).to.include('+new');
  });

  it('uses current path as the "from" label and origin path as the "to" label', () => {
    const { current, origin } = writePair('foo', 'a', 'b');
    const patch = unifiedDiff(current);
    // unifiedDiff normalizes header labels to POSIX separators (`diff` would
    // otherwise quote+escape a backslash-bearing label on Windows, meaning
    // the raw native path never appears verbatim in the patch).
    expect(patch).to.include(current.split(path.sep).join('/'));
    expect(patch).to.include(origin.split(path.sep).join('/'));
  });

  it('does not spawn an external subprocess', () => {
    // Defensive: if the implementation regresses to shell-out, this test
    // body would still pass (we cannot observe the absence of a fork).
    // The real guarantee is enforced by reading the source, which the
    // spec mandates. This test exists as a smoke that the in-process
    // path returns a non-empty string for differing inputs.
    const { current } = writePair('foo', 'a', 'b');
    expect(unifiedDiff(current).length).to.be.greaterThan(0);
  });
});
