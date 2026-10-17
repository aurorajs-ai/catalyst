/**
 * Contract of the scaffold dotfile table: the mirror stores `.gitignore` and `.npmrc` without the
 * leading dot because `npm pack` drops those names from a tarball. Runner: `pnpm test:packager`.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mirrorPath, SCAFFOLD_DOTFILES } from './scaffold-dotfiles.mjs';

describe('SCAFFOLD_DOTFILES', () => {
  it('declares exactly the two names npm excludes from a tarball', () => {
    assert.deepEqual(SCAFFOLD_DOTFILES, { '.gitignore': 'gitignore', '.npmrc': 'npmrc' });
  });
});

describe('mirrorPath', () => {
  it('drops the leading dot of a declared dotfile at any depth', () => {
    assert.equal(mirrorPath('.gitignore'), 'gitignore');
    assert.equal(mirrorPath('.npmrc'), 'npmrc');
    assert.equal(mirrorPath('src/.gitignore'), 'src/gitignore');
  });

  it('leaves every other path untouched', () => {
    assert.equal(mirrorPath('.editorconfig'), '.editorconfig');
    assert.equal(mirrorPath('src/app.gitignore'), 'src/app.gitignore');
    assert.equal(mirrorPath('docs/gitignore.md'), 'docs/gitignore.md');
  });
});
