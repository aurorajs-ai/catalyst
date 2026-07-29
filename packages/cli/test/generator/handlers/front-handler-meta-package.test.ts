/**
 * Tests for the meta-package dispatch in `addFrontPackage`.
 *
 * Coverage:
 * 1. FRONT_PACKAGES catalog shape — Identity entry exists with correct members.
 * 2. Meta-package member expansion (real filesystem):
 *    - Both `iam` AND `o-auth` template trees are copied into `frontend/`.
 *    - Copy destination equals `join(cwd, 'frontend')`, NOT the repo root.
 * 3. cwd guard: missing `frontend/src` throws a clear error message.
 *
 * What this suite does NOT cover:
 * - Installer execution: `runFrontPackageInstaller` resolves `installers/front/identity.js`
 *   against `dist/` which is absent in the ts-node test environment, so it returns early.
 *   The cwd guard and member-copy expansion are tested here; the wiring methods
 *   (`registerFrontNavigation`, `swapCurrentAccountAdapter`) are covered by
 *   `test/codegen/frontend/register-front-navigation.test.ts` and
 *   `test/generator/packages/front-package-helpers.swap.test.ts`.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { FRONT_PACKAGES } from '../../../src/generator/domain/config.js';
import { addFrontPackage } from '../../../src/generator/handlers/front.handler.js';

describe('addFrontPackage / Identity meta-package', () => {
  describe('FRONT_PACKAGES catalog', () => {
    it('contains exactly one identity-related entry named "Identity (IAM + OAuth)"', () => {
      const identityEntries = FRONT_PACKAGES.filter(
        (p) =>
          p.name.toLowerCase().includes('identity') ||
          p.name.toLowerCase().includes('iam') ||
          p.name.toLowerCase().includes('oauth'),
      );
      expect(identityEntries).to.have.length(1);
      expect(identityEntries[0].name).to.equal('Identity (IAM + OAuth)');
    });

    it('identity entry has packageFolder "identity"', () => {
      const entry = FRONT_PACKAGES.find((p) => p.name === 'Identity (IAM + OAuth)');
      expect(entry).to.exist;
      expect(entry!.packageFolder).to.equal('identity');
    });

    it('identity entry declares members: ["iam", "o-auth"]', () => {
      const entry = FRONT_PACKAGES.find((p) => p.name === 'Identity (IAM + OAuth)');
      expect(entry).to.exist;
      expect(entry!.members).to.deep.equal(['iam', 'o-auth']);
    });

    it('does NOT contain standalone "iam" or "o-auth" entries', () => {
      const standalone = FRONT_PACKAGES.filter(
        (p) => p.packageFolder === 'iam' || p.packageFolder === 'o-auth',
      );
      expect(standalone, 'should have no standalone iam or o-auth entries').to.have.length(0);
    });
  });

  describe('meta-package dispatch (real filesystem)', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = join(tmpdir(), `aurora-front-pkg-${Date.now()}`);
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

    it('copies BOTH iam and o-auth member dirs into frontend/', async () => {
      await addFrontPackage('identity', {});

      const frontendDir = join(tempDir, 'frontend');

      // Both member trees must be present under frontend/
      const iamNavigation = join(
        frontendDir,
        'src',
        'app',
        'domains',
        'admin',
        'bounded-contexts',
        'iam',
        'iam.navigation.ts',
      );
      const oauthNavigation = join(
        frontendDir,
        'src',
        'app',
        'domains',
        'admin',
        'bounded-contexts',
        'o-auth',
        'o-auth.navigation.ts',
      );
      expect(
        fs.existsSync(iamNavigation),
        `iam navigation should exist at ${iamNavigation}`,
      ).to.be.true;
      expect(
        fs.existsSync(oauthNavigation),
        `o-auth navigation should exist at ${oauthNavigation}`,
      ).to.be.true;
    });

    it('copy destination equals join(process.cwd(), "frontend") — monorepo-root contract', async () => {
      await addFrontPackage('identity', {});

      // Files must land under <tempDir>/frontend/, NOT directly under <tempDir>/
      const inFrontend = fs.existsSync(
        join(tempDir, 'frontend', 'src', 'app', 'domains', 'admin', 'bounded-contexts', 'iam', 'iam.navigation.ts'),
      );
      const inRoot = fs.existsSync(
        join(tempDir, 'src', 'app', 'domains', 'admin', 'bounded-contexts', 'iam', 'iam.navigation.ts'),
      );
      expect(inFrontend, 'iam files must land under frontend/').to.be.true;
      expect(inRoot, 'iam files must NOT land directly under monorepo root').to.be.false;
    });
  });

  describe('cwd guard', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = join(tmpdir(), `aurora-front-cwd-guard-${Date.now()}`);
      fs.mkdirSync(tempDir, { recursive: true });
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws a clear error when frontend/src does not exist under cwd', async () => {
      // No frontend/ directory at all
      let thrown: Error | undefined;
      try {
        await addFrontPackage('identity', {});
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'addFrontPackage must throw when cwd is not a monorepo root').to.exist;
      expect(thrown!.message).to.include('monorepo root');
      expect(thrown!.message).to.include('frontend');
    });

    it('throws a clear error when frontend/tsconfig.json is missing (src exists but no tsconfig)', async () => {
      // Create frontend/src but NOT tsconfig.json — installer would throw after copy
      fs.mkdirSync(join(tempDir, 'frontend', 'src'), { recursive: true });

      let thrown: Error | undefined;
      try {
        await addFrontPackage('identity', {});
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'addFrontPackage must throw when tsconfig.json is missing').to.exist;
      expect(thrown!.message).to.include('monorepo root');
      expect(thrown!.message).to.include('frontend');
    });
  });
});
