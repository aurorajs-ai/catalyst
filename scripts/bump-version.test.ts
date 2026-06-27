/**
 * TDD spec for `scripts/bump-version.ts`.
 *
 * Runner: `node --import tsx --test scripts/bump-version.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * Tests cover the pure-function core ONLY. Git operations and real
 * package.json writes are NOT exercised here — git is tested manually
 * on a throwaway branch (noted in the implementation report).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { computeVersion, validateArg, writeVersions } from './bump-version.js';

// ── computeVersion ────────────────────────────────────────────────────────────

describe('computeVersion', () => {
  describe('increment keywords', () => {
    it('patch: increments patch and resets nothing (1.0.0 → 1.0.1)', () => {
      assert.equal(computeVersion('1.0.0', 'patch'), '1.0.1');
    });

    it('patch: increments patch on a non-zero version (1.2.3 → 1.2.4)', () => {
      assert.equal(computeVersion('1.2.3', 'patch'), '1.2.4');
    });

    it('minor: increments minor and resets patch (1.0.5 → 1.1.0)', () => {
      assert.equal(computeVersion('1.0.5', 'minor'), '1.1.0');
    });

    it('minor: increments minor on a non-zero version (1.2.3 → 1.3.0)', () => {
      assert.equal(computeVersion('1.2.3', 'minor'), '1.3.0');
    });

    it('major: increments major and resets minor + patch (1.2.3 → 2.0.0)', () => {
      assert.equal(computeVersion('1.2.3', 'major'), '2.0.0');
    });

    it('major: works from 0.x.y (0.0.1 → 1.0.0)', () => {
      assert.equal(computeVersion('0.0.1', 'major'), '1.0.0');
    });
  });

  describe('explicit version passthrough', () => {
    it('returns the explicit version unchanged (3.1.4 → 3.1.4)', () => {
      assert.equal(computeVersion('1.2.3', '3.1.4'), '3.1.4');
    });

    it('accepts 0.0.0 as explicit version', () => {
      assert.equal(computeVersion('1.0.0', '0.0.0'), '0.0.0');
    });
  });

  describe('malformed current version — must throw before writing anything', () => {
    it('throws when current is a pre-release string (1.0.0-rc.1 + patch)', () => {
      assert.throws(() => computeVersion('1.0.0-rc.1', 'patch'), /malformed|invalid/i);
    });

    it('throws when current is incomplete (1.2 + minor)', () => {
      assert.throws(() => computeVersion('1.2', 'minor'), /malformed|invalid/i);
    });

    it('throws when current is empty string (major)', () => {
      assert.throws(() => computeVersion('', 'major'), /malformed|invalid/i);
    });

    it('does NOT throw when bump is an explicit x.y.z (current is never parsed)', () => {
      // Explicit passthrough ignores current entirely
      assert.equal(computeVersion('1.0.0-rc.1', '2.0.0'), '2.0.0');
    });
  });
});

// ── validateArg ───────────────────────────────────────────────────────────────

describe('validateArg', () => {
  describe('valid inputs', () => {
    it('accepts "patch"', () => {
      assert.doesNotThrow(() => validateArg('patch'));
    });

    it('accepts "minor"', () => {
      assert.doesNotThrow(() => validateArg('minor'));
    });

    it('accepts "major"', () => {
      assert.doesNotThrow(() => validateArg('major'));
    });

    it('accepts a valid semver string "1.2.3"', () => {
      assert.doesNotThrow(() => validateArg('1.2.3'));
    });

    it('accepts "0.0.0"', () => {
      assert.doesNotThrow(() => validateArg('0.0.0'));
    });

    it('accepts "10.20.30"', () => {
      assert.doesNotThrow(() => validateArg('10.20.30'));
    });
  });

  describe('invalid inputs — must throw', () => {
    it('throws on empty string', () => {
      assert.throws(() => validateArg(''), /invalid/i);
    });

    it('throws on "foo"', () => {
      assert.throws(() => validateArg('foo'), /invalid/i);
    });

    it('throws on "1.2" (incomplete semver)', () => {
      assert.throws(() => validateArg('1.2'), /invalid/i);
    });

    it('throws on "1.2.3.4" (too many parts)', () => {
      assert.throws(() => validateArg('1.2.3.4'), /invalid/i);
    });

    it('throws on "v1.2.3" (leading v)', () => {
      assert.throws(() => validateArg('v1.2.3'), /invalid/i);
    });

    it('throws on "1.x.3" (non-numeric part)', () => {
      assert.throws(() => validateArg('1.x.3'), /invalid/i);
    });
  });
});

// ── writeVersions ─────────────────────────────────────────────────────────────

describe('writeVersions', () => {
  /**
   * Creates a temp directory with fixture package.json files,
   * runs writeVersions, and returns a helper that reads each file back.
   */
  function setupFixtures(fixtures: Record<string, unknown>): {
    dir: string;
    paths: string[];
    read: (name: string) => Record<string, unknown>;
  } {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bump-version-test-'));
    const paths: string[] = [];

    for (const [name, content] of Object.entries(fixtures)) {
      const filePath = path.join(dir, name);
      fs.writeFileSync(filePath, JSON.stringify(content, null, 2) + '\n', 'utf8');
      paths.push(filePath);
    }

    const read = (name: string): Record<string, unknown> => {
      const raw = fs.readFileSync(path.join(dir, name), 'utf8');
      return JSON.parse(raw) as Record<string, unknown>;
    };

    return { dir, paths, read };
  }

  it('updates the version field in all three fixture files', () => {
    const { paths, read } = setupFixtures({
      'root.json': { name: 'root', version: '0.0.1', private: true },
      'frontend.json': { name: 'frontend', version: '0.0.0', private: true },
      'backend.json': { name: 'backend', version: '0.0.1', private: true },
    });

    writeVersions(paths, '1.2.3');

    assert.equal(read('root.json').version, '1.2.3');
    assert.equal(read('frontend.json').version, '1.2.3');
    assert.equal(read('backend.json').version, '1.2.3');
  });

  it('preserves all other keys in the JSON (does not mutate other fields)', () => {
    const { paths, read } = setupFixtures({
      'pkg.json': { name: 'my-app', version: '0.0.1', private: true, scripts: { build: 'tsc' } },
    });

    writeVersions(paths, '2.0.0');

    const result = read('pkg.json');
    assert.equal(result.name, 'my-app');
    assert.equal(result.private, true);
    assert.deepEqual(result.scripts, { build: 'tsc' });
  });

  it('preserves 2-space indentation in the written file', () => {
    const { dir, paths } = setupFixtures({
      'pkg.json': { name: 'test', version: '0.0.1' },
    });

    writeVersions(paths, '1.0.0');

    const raw = fs.readFileSync(path.join(dir, 'pkg.json'), 'utf8');
    // The second line should start with 2 spaces (2-space indent)
    const secondLine = raw.split('\n')[1];
    assert.ok(
      secondLine.startsWith('  ') && !secondLine.startsWith('    '),
      `Expected 2-space indent, got: ${JSON.stringify(secondLine)}`,
    );
  });

  it('preserves trailing newline in the written file', () => {
    const { dir, paths } = setupFixtures({
      'pkg.json': { name: 'test', version: '0.0.1' },
    });

    writeVersions(paths, '1.0.0');

    const raw = fs.readFileSync(path.join(dir, 'pkg.json'), 'utf8');
    assert.ok(raw.endsWith('\n'), 'Expected file to end with a newline character');
  });

  it('does NOT write any file when called with an empty paths array', () => {
    // Simply should not throw; no side effects to verify beyond no error
    assert.doesNotThrow(() => writeVersions([], '1.0.0'));
  });

  it('(--no-git path) writeVersions succeeds without any git check (no git side-effects)', () => {
    // This test represents the --no-git code path: writeVersions is called directly,
    // which means no assertCleanWorkingTree is involved. If writeVersions required git,
    // this would fail in a clean environment or CI without git.
    const { paths, read } = setupFixtures({
      'root.json': { name: 'root', version: '0.0.1' },
    });
    assert.doesNotThrow(() => writeVersions(paths, '0.1.0'));
    assert.equal(read('root.json').version, '0.1.0');
  });
});
