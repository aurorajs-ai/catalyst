/**
 * Unit tests for `CodeWriter.generateFrontNavigation()`.
 *
 * Coverage:
 * (1) New child on empty `items: []` → appended child has `permission: '<bc>.<mod>.access'`.
 * (2) Group object gains `permission: '<bc>.access'` when absent.
 * (3) No-overwrite: pre-existing child with a DIFFERENT permission is left untouched.
 * (4) Idempotency: running twice when permissions already present is a byte-for-byte no-op.
 * (5) Backfill: existing child WITHOUT permission gets `permission` added on a subsequent run.
 *
 * Architecture note: `generateFrontNavigation` reads the nav file at
 * `<cwd>/<srcDirectory>/<DASHBOARD_CONTAINER>/<bcKebab>/<bcKebab>.navigation.ts`.
 * We create a minimal `<tempDir>/frontend/tsconfig.json` (same pattern as
 * register-front-navigation.test.ts) and set `srcDirectory = 'frontend/src'`.
 * `DASHBOARD_CONTAINER` mirrors the current value in `domain/config.ts`
 * (`app/domains/admin/apps`, renamed from `bounded-contexts` in 2c91fa7d).
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';

// ── constants ──────────────────────────────────────────────────────────────────

const SRC_DIR = 'frontend/src';
// mirrors DASHBOARD_CONTAINER in domain/config.ts
const DASHBOARD_CONTAINER = 'app/domains/admin/apps';

const BC = 'iam';
const MOD = 'account';
const MOD_NAMES = 'accounts';

/**
 * Minimal tsconfig.json that ts-morph accepts without loading project files.
 */
const MINIMAL_TSCONFIG = JSON.stringify(
  {
    compilerOptions: {
      module: 'Node16',
      moduleResolution: 'Node16',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
    },
    include: ['src/**/*.ts'],
  },
  null,
  2,
);

// ── fixture builders ───────────────────────────────────────────────────────────

/**
 * Builds the content of `iam.navigation.ts` with the given items array body.
 *
 * @param groupExtra - extra properties to add inside the group object (before `items`).
 *   Pass `permission: 'iam.access',` to pre-seed a group permission.
 * @param itemsBody  - content inside `items: [...]`.
 */
function makeNavFixture(groupExtra: string, itemsBody: string): string {
  return `/**
 * @aurora-catalyst-generated
 */
import type { NavItem } from '../../layout/sidebar/types';

export const iamNavigation: NavItem[] = [
  {
    title: 'Iam',
    translation: 'navigation.Iam',
    url: '/iam',
    icon: '',
    ${groupExtra}items: [${itemsBody}],
  },
];
`;
}

/**
 * Build a child nav item literal (as it would appear inside `items: [...]`).
 */
function makeChildItem(overrides: { permission?: string } = {}): string {
  const permPart = overrides.permission ? `, permission: '${overrides.permission}'` : '';
  return `{ title: 'Accounts', translation: 'navigation.Accounts', url: '/iam/account'${permPart} }`;
}

// ── setup / teardown helper ───────────────────────────────────────────────────

interface TestSetup {
  cleanup: () => void;
  codeWriter: CodeWriter;
  navFilePath: string;
  tempDir: string;
}

function setupTempDir(navFileContent: string): TestSetup {
  const tempDir = join(tmpdir(), `aurora-gen-nav-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const frontendDir = join(tempDir, 'frontend');
  const navDir = join(frontendDir, 'src', DASHBOARD_CONTAINER, BC);
  const navFilePath = join(navDir, `${BC}.navigation.ts`);

  // Create directory tree
  fs.mkdirSync(navDir, { recursive: true });
  // Write minimal tsconfig.json at <tempDir>/frontend/tsconfig.json
  fs.writeFileSync(join(frontendDir, 'tsconfig.json'), MINIMAL_TSCONFIG, 'utf8');
  // Write the navigation fixture
  fs.writeFileSync(navFilePath, navFileContent, 'utf8');

  const originalCwd = process.cwd();
  process.chdir(tempDir);

  const codeWriter = new CodeWriter({
    aggregateName: 'IamAccount',
    apiDirectory: '@api/graphql',
    appDirectory: 'app',
    boundedContextName: BC,
    hasI18n: false,
    moduleName: MOD,
    moduleNames: MOD_NAMES,
    srcDirectory: SRC_DIR,
  });

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    },
    codeWriter,
    navFilePath,
    tempDir,
  };
}

function readNavFile(navFilePath: string): string {
  return fs.readFileSync(navFilePath, 'utf8');
}

// ── invocation helper ─────────────────────────────────────────────────────────

function runGenerate(codeWriter: CodeWriter): void {
  codeWriter.generateFrontNavigation(SRC_DIR, BC, MOD, MOD_NAMES);
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe('CodeWriter.generateFrontNavigation()', () => {
  describe('(1) New child has permission: <bc>.<mod>.access', () => {
    it('appended child contains permission property', () => {
      const { cleanup, codeWriter, navFilePath } = setupTempDir(makeNavFixture('', ''));
      try {
        runGenerate(codeWriter);
        const text = readNavFile(navFilePath);
        expect(text).to.include("permission: 'iam.account.access'");
      } finally {
        cleanup();
      }
    });
  });

  describe('(2) Group object gains permission: <bc>.access when absent', () => {
    it('adds permission property to the group object', () => {
      const { cleanup, codeWriter, navFilePath } = setupTempDir(makeNavFixture('', ''));
      try {
        runGenerate(codeWriter);
        const text = readNavFile(navFilePath);
        expect(text).to.include("permission: 'iam.access'");
      } finally {
        cleanup();
      }
    });
  });

  describe('(3) No-overwrite: pre-existing child permission is preserved', () => {
    it('does NOT overwrite a child that already has a different permission', () => {
      // Pre-existing child has 'iam.account.get' (a hand-tuned key, distinct from the
      // generated '<bc>.<mod>.access' default)
      const existingChild = makeChildItem({ permission: 'iam.account.get' });
      const { cleanup, codeWriter, navFilePath } = setupTempDir(makeNavFixture('', existingChild));
      try {
        runGenerate(codeWriter);
        const text = readNavFile(navFilePath);
        // The hand-tuned key must still be present
        expect(text).to.include("permission: 'iam.account.get'");
        // The generated key must NOT have been injected (it would replace the hand-tuned one)
        expect(text).to.not.include("permission: 'iam.account.access'");
      } finally {
        cleanup();
      }
    });
  });

  describe('(4) Idempotency: second run is a byte-for-byte no-op', () => {
    it('re-running when permissions already present does not change the file', () => {
      const { cleanup, codeWriter, navFilePath } = setupTempDir(makeNavFixture('', ''));
      try {
        runGenerate(codeWriter);
        const afterFirst = readNavFile(navFilePath);

        // Create a fresh CodeWriter in the same cwd and run again
        const codeWriter2 = new CodeWriter({
          aggregateName: 'IamAccount',
          apiDirectory: '@api/graphql',
          appDirectory: 'app',
          boundedContextName: BC,
          hasI18n: false,
          moduleName: MOD,
          moduleNames: MOD_NAMES,
          srcDirectory: SRC_DIR,
        });
        codeWriter2.generateFrontNavigation(SRC_DIR, BC, MOD, MOD_NAMES);
        const afterSecond = readNavFile(navFilePath);

        expect(afterSecond).to.equal(afterFirst);
      } finally {
        cleanup();
      }
    });
  });

  describe('(5) Backfill: existing child without permission gets permission added', () => {
    it('adds permission to a child that is missing it', () => {
      // Pre-existing child WITHOUT permission
      const existingChild = makeChildItem();
      const { cleanup, codeWriter, navFilePath } = setupTempDir(makeNavFixture('', existingChild));
      try {
        runGenerate(codeWriter);
        const text = readNavFile(navFilePath);
        // The generated permission should have been backfilled
        expect(text).to.include("permission: 'iam.account.access'");
        // Backfill must MUTATE the existing child, not append a duplicate one:
        // there must be exactly one item with this url.
        expect((text.match(/url: '\/iam\/account'/g) ?? []).length).to.equal(1);
      } finally {
        cleanup();
      }
    });
  });

  describe('(6) No-overwrite: pre-existing GROUP permission is preserved', () => {
    it('does NOT overwrite a group that already has a different permission', () => {
      // Group already carries a hand-tuned permission key (mirrors hub's launchpad case).
      const { cleanup, codeWriter, navFilePath } = setupTempDir(
        makeNavFixture("permission: 'iam.handTuned',\n    ", ''),
      );
      try {
        runGenerate(codeWriter);
        const text = readNavFile(navFilePath);
        // The hand-tuned group key must survive.
        expect(text).to.include("permission: 'iam.handTuned'");
        // The generated group key must NOT have been injected on top of it.
        expect(text).to.not.include("permission: 'iam.access'");
      } finally {
        cleanup();
      }
    });
  });
});
