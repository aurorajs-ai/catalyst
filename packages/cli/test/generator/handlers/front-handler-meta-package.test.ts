/**
 * Tests for the meta-package dispatch in the frontend half (`addFrontPackage`).
 *
 * Coverage: member expansion (real filesystem). The `iam`, `o-auth` AND `tools` template trees
 * are copied into `frontend/`, and the copy destination equals `join(cwd, 'frontend')`, NOT the
 * repo root.
 *
 * Not covered here (tested elsewhere):
 * - The catalog table: `test/generator/domain/package-catalog.test.ts`.
 * - The monorepo-root guard: the workspace validation of `addPackage` runs before any half
 *   (`test/generator/handlers/add-package.test.ts`).
 * - Installer execution: `runFrontPackageInstaller` resolves `installers/front/identity.js`
 *   next to the handler, which does not exist under ts-node, so it returns early. The wiring is
 *   covered by `test/generator/packages/front-package-helpers.*.test.ts`.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.js';
import { addFrontPackage } from '../../../src/generator/handlers/front.handler.js';

const identity = PACKAGES.find((p) => p.packageFolder === 'identity')!;

const dictionaryPathOf = (root: string) =>
  join(root, 'frontend', 'public', 'i18n', 'navigation', 'es.json');

const fragmentOf = (member: string) =>
  JSON.parse(
    fs.readFileSync(
      join(getBaseTemplatesDir(), 'frontend', 'navigation-i18n', member, 'es.json'),
      'utf8',
    ),
  ) as Record<string, string>;

const appNavigation = (root: string, bc: string) =>
  join(root, 'src', 'app', 'domains', 'admin', 'apps', bc, `${bc}.navigation.ts`);

describe('addFrontPackage / Identity meta-package', () => {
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

  it('copies the iam, o-auth and tools member dirs into frontend/', async () => {
    await addFrontPackage(identity, {});

    const frontendDir = join(tempDir, 'frontend');
    for (const bc of ['iam', 'o-auth', 'tools']) {
      const navigation = appNavigation(frontendDir, bc);
      expect(fs.existsSync(navigation), `${bc} navigation should exist at ${navigation}`).to.be
        .true;
    }
  });

  it('copy destination equals join(process.cwd(), "frontend") — monorepo-root contract', async () => {
    await addFrontPackage(identity, {});

    const inFrontend = fs.existsSync(appNavigation(join(tempDir, 'frontend'), 'iam'));
    const inRoot = fs.existsSync(appNavigation(tempDir, 'iam'));
    expect(inFrontend, 'iam files must land under frontend/').to.be.true;
    expect(inRoot, 'iam files must NOT land directly under monorepo root').to.be.false;
  });

  describe('navigation i18n fragments', () => {
    beforeEach(() => {
      fs.mkdirSync(join(tempDir, 'frontend', 'public', 'i18n', 'navigation'), {
        recursive: true,
      });
      fs.writeFileSync(dictionaryPathOf(tempDir), '{\n  "IAM": "Mi IAM"\n}\n');
    });

    it('merges the fragment of each template tree and keeps the consumer translations, even with --force', async () => {
      await addFrontPackage(identity, { force: true });

      const dictionary = JSON.parse(fs.readFileSync(dictionaryPathOf(tempDir), 'utf8')) as Record<
        string,
        string
      >;
      for (const member of ['identity', 'tools']) {
        for (const [key, value] of Object.entries(fragmentOf(member))) {
          expect(dictionary[key], `${member}: ${key}`).to.equal(key === 'IAM' ? 'Mi IAM' : value);
        }
      }

      expect(Object.keys(dictionary)[0]).to.equal('IAM');
    });

    it('a second run leaves the dictionary byte-identical', async () => {
      await addFrontPackage(identity, {});
      const first = fs.readFileSync(dictionaryPathOf(tempDir), 'utf8');

      await addFrontPackage(identity, {});

      expect(fs.readFileSync(dictionaryPathOf(tempDir), 'utf8')).to.equal(first);
    });
  });
});
