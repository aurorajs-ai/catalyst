/**
 * The committed mirror stores the scaffold dotfiles undotted (`npm pack` drops `.gitignore` and
 * `.npmrc` from a tarball) with the content of the source file. Inspects the real mirror, like
 * `monorepo-mirror-artifacts.test.mjs`. Runner: `pnpm test:packager`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATES = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates');

// [mirror directory, source directory, dotfile, source lines the packager drops (optional)]
const CASES = [
  // The assistant contract suite does not ship, so neither does the line that ignores its results.
  ['monorepo', '.', '.gitignore', /^backend\/test\/assistant-contract\/results\/\n/m],
  ['monorepo', '.', '.npmrc'],
  ['backend/application', 'backend', '.gitignore'],
  ['frontend/application', 'frontend', '.gitignore'],
  ['mobile/application', 'mobile', '.gitignore'],
];

// The mobile template holds more of them: the native projects carry their own, one level down.
const MOBILE_NESTED_DOTFILES = [
  'android/.gitignore',
  'android/app/.gitignore',
  'ios/.gitignore',
  'ios/App/CapApp-SPM/.gitignore',
];

describe('scaffold dotfiles in the mirror', () => {
  for (const [mirrorDir, sourceDir, dotfile, dropped] of CASES) {
    const undotted = dotfile.slice(1);

    it(`${mirrorDir} holds ${undotted} with the content of ${path.join(sourceDir, dotfile)}`, () => {
      const mirrored = path.join(TEMPLATES, mirrorDir, undotted);
      assert.equal(fs.existsSync(mirrored), true, `${mirrored} is missing`);
      assert.equal(
        fs.readFileSync(mirrored, 'utf8'),
        fs.readFileSync(path.join(REPO_ROOT, sourceDir, dotfile), 'utf8').replace(dropped ?? /(?!)/, ''),
      );
    });

    it(`${mirrorDir} does not hold ${dotfile}`, () => {
      assert.equal(fs.existsSync(path.join(TEMPLATES, mirrorDir, dotfile)), false);
    });
  }
});

describe('scaffold dotfiles of the mobile native projects in the mirror', () => {
  for (const dotfile of MOBILE_NESTED_DOTFILES) {
    const undotted = path.posix.join(path.posix.dirname(dotfile), path.posix.basename(dotfile).slice(1));

    it(`mobile/application holds ${undotted} with the content of mobile/${dotfile}`, () => {
      const mirrored = path.join(TEMPLATES, 'mobile', 'application', undotted);
      assert.equal(fs.existsSync(mirrored), true, `${mirrored} is missing`);
      assert.equal(fs.readFileSync(mirrored, 'utf8'), fs.readFileSync(path.join(REPO_ROOT, 'mobile', dotfile), 'utf8'));
      assert.equal(fs.existsSync(path.join(TEMPLATES, 'mobile', 'application', dotfile)), false);
    });
  }
});
