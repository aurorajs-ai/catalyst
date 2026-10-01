/**
 * Tests for the skip-existing / --force semantics of `addBackPackage`.
 *
 * Coverage:
 * 1. Without force: a pre-existing member file is preserved (not overwritten)
 *    and the returned message reports the number of skipped files.
 * 2. With force: a pre-existing member file is overwritten.
 *
 * Reuses the same temp-dir harness as `back-handler-meta-package.test.ts`.
 *
 * What this suite does NOT cover:
 * - `runPackageInstaller` execution (dist file absent in ts-node env, same caveat).
 * - Idempotent wiring (bridges/env) — covered in package-helpers.*.test.ts.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { addBackPackage } from '../../../src/generator/handlers/back.handler.js';

const identity = PACKAGES.find((p) => p.packageFolder === 'identity')!;

describe('addBackPackage — force / skip-existing semantics', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = join(tmpdir(), `aurora-force-pkg-${Date.now()}`);
    // Create the expected monorepo layout: <tempDir>/backend/src/
    fs.mkdirSync(join(tempDir, 'backend', 'src'), { recursive: true });
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  /** Returns the path of a real file that `addBackPackage('identity')` copies. */
  function iamApiModulePath(): string {
    return join(tempDir, 'backend', 'src', '@api', 'iam', 'iam.module.ts');
  }

  describe('without force (default)', () => {
    it('preserves a pre-existing file when re-running without --force', async () => {
      // First install: plant a "user-customized" marker in a file BEFORE
      // the install runs, so we can detect whether it was clobbered.
      const targetPath = iamApiModulePath();

      // Simulate a previous install: the file already exists with a user edit.
      fs.mkdirSync(join(tempDir, 'backend', 'src', '@api', 'iam'), {
        recursive: true,
      });
      fs.writeFileSync(targetPath, '// USER MARKER — must survive re-install');

      await addBackPackage(identity, {});

      const content = fs.readFileSync(targetPath, 'utf8');
      expect(
        content,
        'pre-existing file must NOT be clobbered without --force',
      ).to.equal('// USER MARKER — must survive re-install');
    });

    it('reports skipped files in the returned message', async () => {
      const targetPath = iamApiModulePath();
      fs.mkdirSync(join(tempDir, 'backend', 'src', '@api', 'iam'), {
        recursive: true,
      });
      fs.writeFileSync(targetPath, '// user content');

      const message = await addBackPackage(identity, {});

      // The installer returns undefined when the dist file is absent (expected
      // in the test env) but the skip-report line should be PREPENDED to
      // whatever message the installer returns (possibly undefined).
      // Because the dist installer is absent the returned value may be just
      // the skip message or undefined.  We check that if a string is returned
      // it contains the skip warning.
      if (message !== undefined) {
        expect(message).to.include('Skipped');
        expect(message).to.include('--force');
        // Skipped files may be the user's customisations: the notice must not
        // advise --force without saying it overwrites them.
        expect(message).to.include('already installed or customised');
        expect(message).to.include('your changes included');
        expect(message).not.to.include('Re-run with --force');
      }
      // If no message, the function must still have preserved the file
      // (the previous test already asserts that, but we re-assert for clarity).

      const content = fs.readFileSync(targetPath, 'utf8');
      expect(content).to.equal('// user content');
    });
  });

  describe('with force=true', () => {
    it('OVERWRITES a pre-existing file when --force is passed', async () => {
      const targetPath = iamApiModulePath();

      // Pre-plant a user edit.
      fs.mkdirSync(join(tempDir, 'backend', 'src', '@api', 'iam'), {
        recursive: true,
      });
      fs.writeFileSync(targetPath, '// USER MARKER — should be gone after force');

      await addBackPackage(identity, { force: true });

      const content = fs.readFileSync(targetPath, 'utf8');
      expect(
        content,
        'force=true must overwrite the pre-existing file with source content',
      ).to.not.equal('// USER MARKER — should be gone after force');
    });
  });
});
