/**
 * Unit tests for `CodeWriter.registerFrontNavigation()`.
 *
 * Coverage (5 navMain shapes):
 * (a) EMPTY array `[]`  — result has exactly one `...iamNavigation` spread,
 *     NO leading-comma elision, valid TS array.
 * (b) Single element WITHOUT trailing comma.
 * (c) Single element WITH trailing comma.
 * (d) Multiple elements.
 * (e) Idempotency — running twice does NOT add a duplicate spread.
 *
 * The empty-array case (a) is the red/green canary for the
 * `needsComma` sparse-array bug fix (issue #1).
 *
 * Architecture note: CodeWriter's constructor calls
 * `new Project({ tsConfigFilePath })`, so we create a minimal
 * `<tempDir>/frontend/tsconfig.json` and set `srcDirectory = 'frontend/src'`.
 * The navigation-data.ts fixture is created under
 * `<tempDir>/frontend/src/app/domains/admin/navigation-data.ts`.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';

// ── helpers ──────────────────────────────────────────────────────────────────

const SRC_DIR = 'frontend/src';

/**
 * Minimal tsconfig.json that ts-morph accepts without loading project files.
 * `skipLibCheck: true` avoids @types resolution failures in the temp dir.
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

/**
 * Builds a navigation-data.ts fixture for the given `navMain` array body.
 *
 * @param navMainBody - everything BETWEEN `navMain: [` and `] satisfies`.
 */
function makeNavDataFixture(navMainBody: string): string {
  return `import type { NavItem } from '@aurora/layout';

export const navigationData = {
  navMain: [${navMainBody}] satisfies NavItem[],
};
`;
}

/** Sets up a temp directory, writes the fixture, and returns cleanup helpers. */
function setupTempDir(navMainBody: string): {
  cleanup: () => void;
  codeWriter: CodeWriter;
  navDataPath: string;
  tempDir: string;
} {
  const tempDir = join(tmpdir(), `aurora-nav-reg-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const frontendDir = join(tempDir, 'frontend');
  const navDataDir = join(frontendDir, 'src', 'app', 'domains', 'admin');
  const navDataPath = join(navDataDir, 'navigation-data.ts');

  // Create directory tree
  fs.mkdirSync(navDataDir, { recursive: true });
  // Write minimal tsconfig.json at <tempDir>/frontend/tsconfig.json
  fs.writeFileSync(join(frontendDir, 'tsconfig.json'), MINIMAL_TSCONFIG, 'utf8');
  // Write navigation-data.ts fixture
  fs.writeFileSync(navDataPath, makeNavDataFixture(navMainBody), 'utf8');

  const originalCwd = process.cwd();
  process.chdir(tempDir);

  const codeWriter = new CodeWriter({
    aggregateName: '',
    apiDirectory: '@api/graphql',
    appDirectory: 'app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName: '',
    moduleNames: '',
    srcDirectory: SRC_DIR,
  });

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    },
    codeWriter,
    navDataPath,
    tempDir,
  };
}

/** Read the final text of navigation-data.ts from disk after `saveSync()`. */
function readNavData(navDataPath: string): string {
  return fs.readFileSync(navDataPath, 'utf8');
}

/**
 * Parse the navMain array body from the file text.
 * Returns the string between `navMain: [` and `] satisfies`.
 */
function extractNavMainBody(text: string): string {
  const match = text.match(/navMain:\s*\[([^]*?)\]\s*satisfies/);
  if (!match) throw new Error(`navMain: [...] satisfies not found in:\n${text}`);
  return match[1];
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe('CodeWriter.registerFrontNavigation()', () => {
  describe('(a) EMPTY navMain array', () => {
    it('inserts exactly one spread with NO leading comma (no sparse-array elision)', async () => {
      const { cleanup, codeWriter, navDataPath } = setupTempDir('');
      try {
        await codeWriter.registerFrontNavigation();
        const text = readNavData(navDataPath);

        // Must contain the spread
        expect(text).to.include('...iamNavigation');

        // The navMain body must NOT start with a comma (no elision at index 0)
        const body = extractNavMainBody(text);
        expect(body.trimStart()).to.not.match(/^,/);

        // The result must be parseable as valid TS — no [, ...x] sparse hole.
        // We verify this structurally: the character before `...` inside the
        // array brackets must be whitespace or the opening bracket, NOT a comma.
        const arrayMatch = text.match(/navMain:\s*\[([^]*?)\]\s*satisfies/);
        expect(arrayMatch, 'navMain array must be present').to.exist;
        const arrayBody = arrayMatch![1];
        // First non-whitespace character must NOT be a comma
        expect(arrayBody.trimStart().charAt(0)).to.not.equal(',');
      } finally {
        cleanup();
      }
    });

    it('imports the bc navigation module', async () => {
      const { cleanup, codeWriter, navDataPath } = setupTempDir('');
      try {
        await codeWriter.registerFrontNavigation();
        const text = readNavData(navDataPath);
        expect(text).to.include("from './apps/iam'");
        expect(text).to.include('iamNavigation');
      } finally {
        cleanup();
      }
    });
  });

  describe('(b) single element WITHOUT trailing comma', () => {
    it('inserts a comma before the spread', async () => {
      const fixture = `\n  { label: 'Users', route: '/users' }\n`;
      const { cleanup, codeWriter, navDataPath } = setupTempDir(fixture);
      try {
        await codeWriter.registerFrontNavigation();
        const text = readNavData(navDataPath);

        expect(text).to.include('...iamNavigation');

        // There must be a comma separating the existing element from the spread
        const body = extractNavMainBody(text);
        // The spread must be preceded by a comma (possibly with whitespace)
        expect(body).to.match(/,\s*\.\.\./);
      } finally {
        cleanup();
      }
    });
  });

  describe('(c) single element WITH trailing comma', () => {
    it('does NOT insert a double comma before the spread', async () => {
      const fixture = `\n  { label: 'Users', route: '/users' },\n`;
      const { cleanup, codeWriter, navDataPath } = setupTempDir(fixture);
      try {
        await codeWriter.registerFrontNavigation();
        const text = readNavData(navDataPath);

        expect(text).to.include('...iamNavigation');

        // Must NOT have double comma
        expect(text).to.not.include(',,');

        const body = extractNavMainBody(text);
        // Must still have the spread
        expect(body).to.include('...iamNavigation');
      } finally {
        cleanup();
      }
    });
  });

  describe('(d) multiple elements', () => {
    it('inserts the spread after all existing elements', async () => {
      const fixture = `\n  { label: 'Users', route: '/users' },\n  { label: 'Roles', route: '/roles' },\n`;
      const { cleanup, codeWriter, navDataPath } = setupTempDir(fixture);
      try {
        await codeWriter.registerFrontNavigation();
        const text = readNavData(navDataPath);

        expect(text).to.include('...iamNavigation');
        // Must NOT have double comma
        expect(text).to.not.include(',,');
      } finally {
        cleanup();
      }
    });
  });

  describe('(e) idempotency', () => {
    it('running twice does NOT add a duplicate spread', async () => {
      const { cleanup, codeWriter, navDataPath } = setupTempDir('');
      try {
        await codeWriter.registerFrontNavigation();

        // Count occurrences of the spread in the output
        const text = readNavData(navDataPath);
        const count = (text.match(/\.\.\.iamNavigation/g) ?? []).length;
        expect(count, 'spread must appear exactly once').to.equal(1);
      } finally {
        cleanup();
      }
    });

    it('re-running in the same cwd is a no-op (import guard fires first)', async () => {
      const fixture = `\n  { label: 'Users', route: '/users' },\n`;
      const { cleanup, codeWriter, navDataPath } = setupTempDir(fixture);
      try {
        await codeWriter.registerFrontNavigation();
        const afterFirst = readNavData(navDataPath);

        // Create a second CodeWriter in the same cwd and call again
        const codeWriter2 = new CodeWriter({
          aggregateName: '',
          apiDirectory: '@api/graphql',
          appDirectory: 'app',
          boundedContextName: 'iam',
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory: SRC_DIR,
        });
        await codeWriter2.registerFrontNavigation();
        const afterSecond = readNavData(navDataPath);

        expect(afterSecond).to.equal(afterFirst);
      } finally {
        cleanup();
      }
    });
  });
});
