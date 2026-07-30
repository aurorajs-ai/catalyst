/**
 * Behavior contract for the generic HOOK failsafe loader `loadJsonIndex<T>` and
 * its guards — added by `inject-skill-triggers-on-prompt` (D4) to avoid
 * duplicating the `try/catch` + `existsSync` + `JSON.parse` + guard shape that
 * `loadCatalogIndex` already implemented for BR/HR. `loadCatalogIndex` is
 * reimplemented on top of `loadJsonIndex` and must keep its exact behavior —
 * every consumer (`inject-prompt-context.ts`, `architecture-checkpoint.ts`,
 * `harness-rules-content-guard.ts`, `harness-rules/audit.ts`) calls it with the
 * same two-argument signature and expects `null` on any failure, never a throw.
 *
 * Runner: Node's built-in test runner via `tsx`, same lightweight pattern as
 * the rest of `scripts/_catalog-runtime/`. Invoke via `pnpm test:catalog`.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import {
  isCatalogIndex,
  isSkillTriggerIndex,
  loadCatalogIndex,
  loadJsonIndex,
} from './catalog-index.ts';

let root: string;

before(() => {
  root = mkdtempSync(join(tmpdir(), 'catalog-index-'));
});

after(() => {
  rmSync(root, { recursive: true, force: true });
});

const isStringGuard = (value: unknown): value is { ok: string } =>
  typeof value === 'object' && value !== null && typeof (value as { ok?: unknown }).ok === 'string';

describe('loadJsonIndex', () => {
  it('returns null when the file does not exist', () => {
    assert.equal(loadJsonIndex(root, 'nonexistent.json', isStringGuard), null);
  });

  it('returns null on invalid JSON', () => {
    writeFileSync(join(root, 'bad.json'), '{ not valid json', 'utf-8');
    assert.equal(loadJsonIndex(root, 'bad.json', isStringGuard), null);
  });

  it('returns null when the parsed shape fails the guard', () => {
    writeFileSync(join(root, 'wrong-shape.json'), JSON.stringify({ nope: 1 }), 'utf-8');
    assert.equal(loadJsonIndex(root, 'wrong-shape.json', isStringGuard), null);
  });

  it('returns the parsed value when it passes the guard', () => {
    writeFileSync(join(root, 'good.json'), JSON.stringify({ ok: 'yes' }), 'utf-8');
    assert.deepEqual(loadJsonIndex(root, 'good.json', isStringGuard), { ok: 'yes' });
  });

  it('never throws — an unreadable path degrades to null', () => {
    // A directory where a file is expected: readFileSync throws EISDIR.
    mkdirSync(join(root, 'a-directory'));
    assert.doesNotThrow(() => loadJsonIndex(root, 'a-directory', isStringGuard));
    assert.equal(loadJsonIndex(root, 'a-directory', isStringGuard), null);
  });
});

describe('loadCatalogIndex reimplemented on loadJsonIndex — behavior preserved', () => {
  it('returns null when the file does not exist', () => {
    assert.equal(loadCatalogIndex(root, 'nonexistent-catalog.json'), null);
  });

  it('returns null on invalid JSON', () => {
    writeFileSync(join(root, 'bad-catalog.json'), '{ not valid', 'utf-8');
    assert.equal(loadCatalogIndex(root, 'bad-catalog.json'), null);
  });

  it('returns null when byId is missing', () => {
    writeFileSync(join(root, 'no-byid.json'), JSON.stringify({ byPath: [] }), 'utf-8');
    assert.equal(loadCatalogIndex(root, 'no-byid.json'), null);
  });

  it('returns null when a byPath entry lacks pattern/ruleIds', () => {
    writeFileSync(
      join(root, 'malformed-bypath.json'),
      JSON.stringify({ byId: {}, byPath: [{ ruleIds: ['X-1'] }] }),
      'utf-8',
    );
    assert.equal(loadCatalogIndex(root, 'malformed-bypath.json'), null);
  });

  it('returns the parsed index for a well-formed catalog', () => {
    const index = {
      byId: { 'X-1': { id: 'X-1' } },
      byPath: [{ pattern: 'foo/**', ruleIds: ['X-1'] }],
    };
    writeFileSync(join(root, 'valid-catalog.json'), JSON.stringify(index), 'utf-8');
    assert.deepEqual(loadCatalogIndex(root, 'valid-catalog.json'), index);
  });
});

describe('isCatalogIndex', () => {
  it('accepts a well-formed index', () => {
    assert.equal(isCatalogIndex({ byId: {}, byPath: [] }), true);
  });

  it('rejects non-objects', () => {
    assert.equal(isCatalogIndex(null), false);
    assert.equal(isCatalogIndex('a string'), false);
  });
});

describe('isSkillTriggerIndex', () => {
  it('accepts a well-formed skill trigger index', () => {
    assert.equal(
      isSkillTriggerIndex({
        skills: [{ name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas'] }],
      }),
      true,
    );
  });

  it('accepts an empty skills array', () => {
    assert.equal(isSkillTriggerIndex({ skills: [] }), true);
  });

  it('rejects a missing skills array', () => {
    assert.equal(isSkillTriggerIndex({}), false);
  });

  it('rejects a skills array with a malformed entry (missing path)', () => {
    assert.equal(isSkillTriggerIndex({ skills: [{ name: 'x', triggers: [] }] }), false);
  });

  it('rejects a skills entry whose triggers are not all strings', () => {
    assert.equal(
      isSkillTriggerIndex({ skills: [{ name: 'x', path: 'x.md', triggers: ['ok', 5] }] }),
      false,
    );
  });

  it('rejects non-objects', () => {
    assert.equal(isSkillTriggerIndex(null), false);
    assert.equal(isSkillTriggerIndex([1, 2, 3]), false);
  });
});
