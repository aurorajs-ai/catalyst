/**
 * Regression coverage for the packager steps that operate on the emitted `.husky/pre-commit`, the
 * generated-catalog files and the copied `scripts/`/`cliter/` subtrees (`copyMonorepo()` /
 * `normalizeGeneratedTimestamps()` in `monorepo.mjs`). Those functions read/write a hardcoded
 * `${PUBLISH}` path rather than a parameterized directory, so — unlike
 * `editPackageJson`/`editPnpmWorkspace` — they cannot be driven in isolation via `emitTemplate()`.
 * This inspects the real, committed template mirror instead, the same pattern
 * `monorepo-script-paths.test.mjs` already uses.
 *
 * Several assertions below compare the emitted tree against the SOURCE tree rather than against a
 * hand-written list of expected file names. The invariant being protected is "copied in full", and
 * an enumerated list states it less precisely while also rotting the moment someone adds a file to
 * the runtime. The coupling is deliberate: if a source file appears and the mirror is not
 * regenerated, this fails locally and immediately, which is a faster signal than waiting for
 * `cli-template-drift-check.yml` to say the same thing in CI.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATE_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'monorepo');
const SENTINEL_TIMESTAMP = '1970-01-01T00:00:00.000Z';

/** Sorted file names directly inside `relativeDir`, resolved against `root`. */
function fileNamesIn(root, relativeDir) {
  return fs
    .readdirSync(path.join(root, relativeDir), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}

describe('the emitted .husky/pre-commit', () => {
  const content = fs.readFileSync(path.join(TEMPLATE_DIR, '.husky', 'pre-commit'), 'utf8');

  it('keeps the harness-rules catalog block, which a scaffolded app CAN now run', () => {
    assert.match(content, /run_catalog 'harness-rules'/);
    assert.match(content, /hr:generate/);
    assert.match(content, /hr:validate/);
  });

  it('keeps the barrel-lint block, which a scaffolded app CAN now run', () => {
    assert.match(content, /hr:lint-barrels/);
  });

  it('keeps the business-rules catalog block, which a scaffolded app CAN run', () => {
    assert.match(content, /run_catalog 'business-rules'/);
    assert.match(content, /br:generate/);
    assert.match(content, /br:validate/);
  });
});

describe('the emitted generated-catalog artifacts', () => {
  it("normalizes cliter/business-rules-index.json's generatedAt to a fixed sentinel", () => {
    const index = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'cliter', 'business-rules-index.json'), 'utf8'),
    );

    assert.equal(index.generatedAt, SENTINEL_TIMESTAMP);
  });

  it("normalizes cliter/harness-rules-index.json's generatedAt to a fixed sentinel", () => {
    const index = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'cliter', 'harness-rules-index.json'), 'utf8'),
    );

    assert.equal(index.generatedAt, SENTINEL_TIMESTAMP);
  });

  it('normalizes the business-rules and harness-rules INDEX.md "- Generado:" line', () => {
    for (const relativePath of ['business-rules', 'harness-rules']) {
      const content = fs.readFileSync(
        path.join(TEMPLATE_DIR, 'docs', relativePath, 'INDEX.md'),
        'utf8',
      );

      assert.match(content, new RegExp(`- Generado: \`${SENTINEL_TIMESTAMP}\``));
    }
  });
});

describe('the emitted template ships the harness runtime the shipped hooks import', () => {
  for (const relativeDir of [
    path.join('scripts', '_catalog-runtime'),
    path.join('scripts', 'harness-rules'),
  ]) {
    it(`${relativeDir} is copied in full, tests included`, () => {
      assert.deepEqual(fileNamesIn(TEMPLATE_DIR, relativeDir), fileNamesIn(REPO_ROOT, relativeDir));
    });

    it(`${relativeDir} is not empty in the emitted tree`, () => {
      assert.ok(
        fileNamesIn(TEMPLATE_DIR, relativeDir).length > 0,
        `${relativeDir} must not be an empty directory — set equality alone would pass on two empty trees`,
      );
    });
  }
});

describe('the emitted template ships the harness-rules catalog', () => {
  const catalogDir = path.join('cliter', 'harness-rules');

  it('copies every topic file', () => {
    assert.deepEqual(fileNamesIn(TEMPLATE_DIR, catalogDir), fileNamesIn(REPO_ROOT, catalogDir));
  });

  it('copies the machine index verbatim, modulo the normalized timestamp', () => {
    const emitted = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'cliter', 'harness-rules-index.json'), 'utf8'),
    );
    const source = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'cliter', 'harness-rules-index.json'), 'utf8'),
    );

    assert.deepEqual(emitted, { ...source, generatedAt: SENTINEL_TIMESTAMP });
  });

  it('emits an index the hooks can actually look rules up in', () => {
    const index = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'cliter', 'harness-rules-index.json'), 'utf8'),
    );

    // Guards the hole verbatim-comparison alone leaves: two structurally empty indexes are equal.
    assert.ok(Object.keys(index.byId ?? {}).length > 0, 'byId must carry rules');
    assert.ok((index.byPath ?? []).length > 0, 'byPath must carry path patterns');
  });

  it('leaves no dangling link in the emitted docs/harness-rules/INDEX.md', () => {
    const indexMdPath = path.join(TEMPLATE_DIR, 'docs', 'harness-rules', 'INDEX.md');
    const content = fs.readFileSync(indexMdPath, 'utf8');
    const links = [...content.matchAll(/\]\((\.{1,2}\/[^)]+\.md)\)/g)].map((match) => match[1]);

    assert.ok(links.length > 0, 'the emitted INDEX.md must link to the catalog files');

    for (const link of links) {
      const resolved = path.resolve(path.dirname(indexMdPath), link);
      assert.ok(
        fs.existsSync(resolved),
        `${link} does not resolve inside the template (${resolved})`,
      );
    }
  });
});

describe('the emitted package.json', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(TEMPLATE_DIR, 'package.json'), 'utf8'));

  for (const scriptName of [
    'hr:generate',
    'hr:validate',
    'hr:check',
    'hr:lint-barrels',
    'test:catalog',
  ]) {
    it(`retains the "${scriptName}" script`, () => {
      assert.ok(
        packageJson.scripts[scriptName],
        `"${scriptName}" must survive editPackageJson()'s delete-list`,
      );
    });
  }

  it('declares fast-glob, which the copied scripts/ tree imports', () => {
    assert.ok(packageJson.devDependencies['fast-glob']);
  });

  it('still strips the packager-only dependencies, which do not travel', () => {
    assert.equal(packageJson.devDependencies['fs-extra'], undefined);
    assert.equal(packageJson.devDependencies['ts-morph'], undefined);
  });
});
