/**
 * Tests for the meta-package dispatch in the backend half (`addBackPackage`).
 *
 * Coverage:
 * 1. Member expansion (real filesystem): the `iam`, `o-auth` AND `tools` template trees are
 *    copied into `backend/`, and the copy destination equals `join(process.cwd(), 'backend')`
 *    (monorepo-root contract), NOT the repo root itself.
 * 2. The `iam` tree ships no IAM seeder bridge.
 *
 * Not covered here (tested elsewhere):
 * - The catalog table: `test/generator/domain/package-catalog.test.ts`.
 * - The monorepo-root guard: the workspace validation of `addPackage` runs before any half
 *   (`test/generator/handlers/add-package.test.ts`).
 * - Installer EXECUTION: `runPackageInstaller` dynamically imports `installers/identity.js`;
 *   under ts-node only the `.ts` exists, so the installer returns early. Its wiring is covered
 *   by `package-helpers.*.test.ts`.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { addBackPackage } from '../../../src/generator/handlers/back.handler.js';

const identity = PACKAGES.find((p) => p.packageFolder === 'identity')!;

describe('addBackPackage / Identity meta-package', () => {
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

  it('copies the iam, o-auth and tools member dirs into backend/', async () => {
    await addBackPackage(identity, {});

    for (const bc of ['iam', 'o-auth', 'tools']) {
      const apiModule = join(tempDir, 'backend', 'src', '@api', bc, `${bc}.module.ts`);
      expect(fs.existsSync(apiModule), `${bc} @api module should exist at ${apiModule}`).to.be
        .true;
    }
  });

  it('copy destination equals join(process.cwd(), "backend") — the monorepo-root contract', async () => {
    await addBackPackage(identity, {});

    const inBackend = fs.existsSync(
      join(tempDir, 'backend', 'src', '@api', 'iam', 'iam.module.ts'),
    );
    const inRoot = fs.existsSync(join(tempDir, 'src', '@api', 'iam', 'iam.module.ts'));
    expect(inBackend, 'iam files must land under backend/').to.be.true;
    expect(inRoot, 'iam files must NOT land directly under monorepo root').to.be.false;
  });

  it('copies the bridge files of each member into @bridges/providers', async () => {
    await addBackPackage(identity, {});

    const providers = join(tempDir, 'backend', 'src', '@bridges', 'providers');
    for (const file of [
      'account-loader.bridge.ts',
      'credential-verifier.bridge.ts',
      'iam-client-reader.bridge.ts',
      'tools-key-value-config.bridge.ts',
      'tools-key-value-seeder.bridge.ts',
      'tools-custom-field-definition-reader.bridge.ts',
      'tools-custom-field-entity-registrar.bridge.ts',
      'tools-custom-field-seeder.bridge.ts',
      'tools-mailbox-inbound.bridge.ts',
      'tools-mailbox-sender.bridge.ts',
    ]) {
      expect(fs.existsSync(join(providers, file)), `${file} should be copied`).to.be.true;
    }
  });

  it('ships no IAM seeder bridge', async () => {
    await addBackPackage(identity, {});

    const providers = join(tempDir, 'backend', 'src', '@bridges', 'providers');
    expect(fs.existsSync(join(providers, 'iam-bounded-context-seeder.bridge.ts'))).to.be.false;
    expect(fs.existsSync(join(providers, 'iam-permission-seeder.bridge.ts'))).to.be.false;
  });
});
