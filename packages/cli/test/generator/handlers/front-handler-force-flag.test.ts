/**
 * Tests for the skip-existing / --force semantics of `addFrontPackage`.
 *
 * Coverage:
 * 1. Without force: a pre-existing member file is preserved (not overwritten)
 *    and the returned message reports the number of skipped files.
 * 2. With force: a pre-existing member file is overwritten.
 *
 * What this suite does NOT cover:
 * - Installer execution (dist file absent in ts-node env — expected).
 * - CodeWriter wiring — covered in installer unit tests.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { addFrontPackage } from '../../../src/generator/handlers/front.handler.js';

const identity = PACKAGES.find((p) => p.packageFolder === 'identity')!;

describe('addFrontPackage — force / skip-existing semantics', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = join(tmpdir(), `aurora-front-force-${Date.now()}`);
    // Create the expected monorepo layout: <tempDir>/frontend/src/ + tsconfig.json
    fs.mkdirSync(join(tempDir, 'frontend', 'src'), { recursive: true });
    fs.writeFileSync(
      join(tempDir, 'frontend', 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { skipLibCheck: true } }),
      'utf8',
    );
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  /** Returns the path of a real file that `addFrontPackage('identity')` copies. */
  function iamNavigationPath(): string {
    return join(
      tempDir,
      'frontend',
      'src',
      'app',
      'domains',
      'admin',
      'apps',
      'iam',
      'iam.navigation.ts',
    );
  }

  describe('without force (default)', () => {
    it('preserves a pre-existing file when re-running without --force', async () => {
      const targetPath = iamNavigationPath();

      // Simulate a previous install: the file already exists with a user edit.
      fs.mkdirSync(join(tempDir, 'frontend', 'src', 'app', 'domains', 'admin', 'apps', 'iam'), {
        recursive: true,
      });
      fs.writeFileSync(targetPath, '// USER MARKER — must survive re-install');

      await addFrontPackage(identity, {});

      const content = fs.readFileSync(targetPath, 'utf8');
      expect(
        content,
        'pre-existing file must NOT be clobbered without --force',
      ).to.equal('// USER MARKER — must survive re-install');
    });

    it('reports skipped files in the returned message', async () => {
      const targetPath = iamNavigationPath();
      fs.mkdirSync(join(tempDir, 'frontend', 'src', 'app', 'domains', 'admin', 'apps', 'iam'), {
        recursive: true,
      });
      fs.writeFileSync(targetPath, '// user content');

      const message = await addFrontPackage(identity, {});

      // The skip notice is always appended when skipped files exist, regardless
      // of whether the installer ran (dist absent in ts-node env).
      expect(message).to.include('Skipped');
      expect(message).to.include('--force');
      expect(message).to.include('already installed or customised');
      expect(message).to.include('your changes included');
      expect(message).not.to.include('Re-run with --force');

      const content = fs.readFileSync(targetPath, 'utf8');
      expect(content).to.equal('// user content');
    });
  });

  describe('with force=true', () => {
    it('OVERWRITES a pre-existing file when --force is passed', async () => {
      const targetPath = iamNavigationPath();

      // Pre-plant a user edit.
      fs.mkdirSync(join(tempDir, 'frontend', 'src', 'app', 'domains', 'admin', 'apps', 'iam'), {
        recursive: true,
      });
      fs.writeFileSync(targetPath, '// USER MARKER — should be gone after force');

      await addFrontPackage(identity, { force: true });

      const content = fs.readFileSync(targetPath, 'utf8');
      expect(
        content,
        'force=true must overwrite the pre-existing file with source content',
      ).to.not.equal('// USER MARKER — should be gone after force');
    });
  });
});
