/**
 * TDD spec for `scripts/release-core-back.ts`.
 *
 * Runner: `node --import tsx --test scripts/release-core-back.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * Covers the pure core only. The orchestration — git, pnpm, npm publish — is not exercised here:
 * publishing is irreversible, so the parts worth locking in a test are the ones that DECIDE
 * whether to publish and WHAT to call things.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assertPublishablePackage, parseBumpSelection, tagNameFor } from './release-core-back.js';

/** Writes a package.json fixture to a temp dir and returns its path. */
const writePackageJson = (content: Record<string, unknown>): string => {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'release-core-back-test-'));
  const filePath = path.join(dir, 'package.json');
  fs.writeFileSync(filePath, JSON.stringify(content, null, 2) + '\n', 'utf8');

  return filePath;
};

// ── parseBumpSelection ────────────────────────────────────────────────────────

describe('parseBumpSelection', () => {
  describe('numbered choices, matching the shell `select` menu it replaces', () => {
    it('1 is patch', () => {
      assert.equal(parseBumpSelection('1'), 'patch');
    });

    it('2 is minor', () => {
      assert.equal(parseBumpSelection('2'), 'minor');
    });

    it('3 is major', () => {
      assert.equal(parseBumpSelection('3'), 'major');
    });

    it('4 cancels', () => {
      assert.equal(parseBumpSelection('4'), 'cancel');
    });
  });

  describe('the words themselves', () => {
    it('accepts patch / minor / major / cancel spelled out', () => {
      assert.equal(parseBumpSelection('patch'), 'patch');
      assert.equal(parseBumpSelection('minor'), 'minor');
      assert.equal(parseBumpSelection('major'), 'major');
      assert.equal(parseBumpSelection('cancel'), 'cancel');
    });

    it('is case-insensitive and ignores surrounding whitespace', () => {
      assert.equal(parseBumpSelection('  MAJOR \n'), 'major');
    });
  });

  describe('anything else is a re-prompt, never a guess', () => {
    it('rejects an unknown word', () => {
      assert.equal(parseBumpSelection('mayor'), null);
    });

    it('rejects an out-of-range number', () => {
      assert.equal(parseBumpSelection('5'), null);
    });

    it('rejects an empty answer — a bare Enter must not publish anything', () => {
      assert.equal(parseBumpSelection(''), null);
    });

    it('rejects an explicit version: this menu bumps, it does not set', () => {
      // Deliberate. `computeVersion` accepts an explicit x.y.z, but offering it here would let a
      // typo like "2.0.0" on a 3.x package silently publish a version that walks backwards.
      assert.equal(parseBumpSelection('1.2.3'), null);
    });
  });
});

// ── assertPublishablePackage ──────────────────────────────────────────────────

describe('assertPublishablePackage', () => {
  it('accepts a package that is not private', () => {
    const filePath = writePackageJson({
      name: '@aurorajs.dev/core-back',
      version: '2.1.2',
      publishConfig: { access: 'public' },
    });

    assert.doesNotThrow(() => assertPublishablePackage(filePath));
  });

  it('refuses a private package — the product line is never published', () => {
    const filePath = writePackageJson({ name: 'aurora-back', version: '0.0.1', private: true });

    assert.throws(() => assertPublishablePackage(filePath), /aurora-back/);
  });

  it('explains why, so whoever trips it understands the two version lines', () => {
    const filePath = writePackageJson({ name: 'aurora-front', version: '0.0.1', private: true });

    assert.throws(() => assertPublishablePackage(filePath), /private|publish/i);
  });

  it('refuses a package.json with no version to bump', () => {
    const filePath = writePackageJson({ name: '@scope/thing' });

    assert.throws(() => assertPublishablePackage(filePath), /version/i);
  });
});

// ── tagNameFor ────────────────────────────────────────────────────────────────

describe('tagNameFor', () => {
  it('namespaces the tag with the unscoped package name', () => {
    // NOT `v3.0.0`: that namespace belongs to the product line (bump-version.ts tags root +
    // backend + frontend as vX.Y.Z). Two release flows sharing one tag namespace collide.
    assert.equal(tagNameFor('@aurorajs.dev/core-back', '3.0.0'), 'core-back-v3.0.0');
  });

  it('handles an unscoped package name', () => {
    assert.equal(tagNameFor('some-lib', '1.0.0'), 'some-lib-v1.0.0');
  });

  it('never produces the product line’s tag shape', () => {
    const tag = tagNameFor('@aurorajs.dev/core-front', '1.2.3');

    assert.ok(!/^v\d/.test(tag), `"${tag}" collides with the product tag namespace`);
  });
});
