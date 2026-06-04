/**
 * Tests for the meta-package dispatch in `addBackPackage`.
 *
 * Coverage:
 * 1. BACK_PACKAGES catalog shape — the Identity entry exists with correct members.
 * 2. Meta-package member expansion (real filesystem):
 *    - Both `iam` AND `o-auth` template trees are copied into `backend/`.
 *    - The copy destination equals `join(process.cwd(), 'backend')` (monorepo-root
 *      contract), NOT the repo root itself.
 * 3. cwd guard: running from a directory without a `backend/src` sub-tree throws
 *    a clear error message telling the operator to run from the monorepo root.
 *
 * What this suite does NOT cover (tested elsewhere):
 * - Installer EXECUTION: `runPackageInstaller` dynamically imports
 *   `dist/…/identity.js`. In the Mocha/ts-node environment that file is absent
 *   (source is `.ts`), so the installer returns early without executing — this is
 *   expected test-time behavior. Installer execution is verified by the live
 *   end-to-end install tasks.
 * - `wireBridgesModule` wiring and `setEnvValue` env mutation are covered by their
 *   own isolated unit tests in `package-helpers.bridges.test.ts` and
 *   `package-helpers.env.test.ts` respectively.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BACK_PACKAGES } from '../../../src/generator/domain/config.js';
import { addBackPackage } from '../../../src/generator/handlers/back.handler.js';

describe('addBackPackage / Identity meta-package', () => {
  describe('BACK_PACKAGES catalog', () => {
    it('contains exactly one identity-related entry named "Identity (IAM + OAuth)"', () => {
      const identityEntries = BACK_PACKAGES.filter(
        (p) =>
          p.name.toLowerCase().includes('identity') ||
          p.name.toLowerCase().includes('iam') ||
          p.name.toLowerCase().includes('oauth'),
      );
      expect(identityEntries).to.have.length(1);
      expect(identityEntries[0].name).to.equal('Identity (IAM + OAuth)');
    });

    it('identity entry has packageFolder "identity"', () => {
      const entry = BACK_PACKAGES.find((p) => p.name === 'Identity (IAM + OAuth)');
      expect(entry).to.exist;
      expect(entry!.packageFolder).to.equal('identity');
    });

    it('identity entry declares members: ["iam", "o-auth"]', () => {
      const entry = BACK_PACKAGES.find((p) => p.name === 'Identity (IAM + OAuth)');
      expect(entry).to.exist;
      expect(entry!.members).to.deep.equal(['iam', 'o-auth']);
    });

    it('does NOT contain standalone "iam" or "o-auth" entries', () => {
      const standalone = BACK_PACKAGES.filter(
        (p) => p.packageFolder === 'iam' || p.packageFolder === 'o-auth',
      );
      expect(
        standalone,
        'should have no standalone iam or o-auth entries',
      ).to.have.length(0);
    });
  });

  describe('meta-package dispatch (real filesystem)', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = join(tmpdir(), `aurora-add-pkg-${Date.now()}`);
      // Create the expected monorepo layout: <tempDir>/backend/src/
      fs.mkdirSync(join(tempDir, 'backend', 'src'), { recursive: true });
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('copies BOTH iam and o-auth member dirs into backend/', async () => {
      // The real templates at src/templates/backend/packages/{iam,o-auth} are
      // copied into <tempDir>/backend/ by addBackPackage.
      await addBackPackage('identity', {});

      const backendDir = join(tempDir, 'backend');

      // (a) Both member trees must be present under backend/.
      const iamApiModule = join(backendDir, 'src', '@api', 'iam', 'iam.module.ts');
      const oauthApiModule = join(
        backendDir,
        'src',
        '@api',
        'o-auth',
        'o-auth.module.ts',
      );
      expect(
        fs.existsSync(iamApiModule),
        `iam @api module should exist at ${iamApiModule}`,
      ).to.be.true;
      expect(
        fs.existsSync(oauthApiModule),
        `o-auth @api module should exist at ${oauthApiModule}`,
      ).to.be.true;
    });

    it('copy destination equals join(process.cwd(), "backend") — the monorepo-root contract', async () => {
      await addBackPackage('identity', {});

      // (b) The destination IS the resolved backend dir, not process.cwd() itself.
      const expectedDest = join(tempDir, 'backend');
      // Smoke-check: a file from the iam tree must land under expectedDest, not under tempDir directly.
      const inBackend = fs.existsSync(
        join(expectedDest, 'src', '@api', 'iam', 'iam.module.ts'),
      );
      const inRoot = fs.existsSync(
        join(tempDir, 'src', '@api', 'iam', 'iam.module.ts'),
      );
      expect(inBackend, 'iam files must land under backend/').to.be.true;
      expect(inRoot, 'iam files must NOT land directly under monorepo root').to.be.false;
    });

    it('also copies iam @bridges/providers bridge files into backend/', async () => {
      await addBackPackage('identity', {});
      const bridgeFile = join(
        tempDir,
        'backend',
        'src',
        '@bridges',
        'providers',
        'account-loader.bridge.ts',
      );
      expect(
        fs.existsSync(bridgeFile),
        `iam bridge file should exist at ${bridgeFile}`,
      ).to.be.true;
    });

    it('also copies o-auth @bridges/providers bridge file into backend/', async () => {
      await addBackPackage('identity', {});
      const bridgeFile = join(
        tempDir,
        'backend',
        'src',
        '@bridges',
        'providers',
        'iam-client-reader.bridge.ts',
      );
      expect(
        fs.existsSync(bridgeFile),
        `o-auth bridge file should exist at ${bridgeFile}`,
      ).to.be.true;
    });
  });

  describe('cwd guard', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      // A flat temp dir with NO backend/src sub-tree — simulates running from
      // inside backend/ or from an unrelated directory.
      tempDir = join(tmpdir(), `aurora-cwd-guard-${Date.now()}`);
      fs.mkdirSync(tempDir, { recursive: true });
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws a clear error when backend/src does not exist under cwd', async () => {
      let thrown: Error | undefined;
      try {
        await addBackPackage('identity', {});
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'addBackPackage must throw when cwd is not a monorepo root').to.exist;
      expect(thrown!.message).to.include('monorepo root');
      expect(thrown!.message).to.include('backend');
    });
  });
});
