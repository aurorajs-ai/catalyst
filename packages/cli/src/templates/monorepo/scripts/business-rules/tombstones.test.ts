import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { CatalogIndex, IndexedRule } from '../_catalog-runtime/types';
import { mergeTombstones, parseTombstoneTable } from './tombstones';
import type { TombstoneFile } from './tombstones';

const HEADER = [
  '# Lápidas de hub',
  '',
  '> Reglas derogadas de este bounded context.',
  '',
  '| ID | Título | Derogada | Cambio | Sucesoras |',
  '| -- | ------ | -------- | ------ | --------- |',
].join('\n');

test('parseTombstoneTable: one row per table line with the three change forms', () => {
  const text = [
    HEADER,
    '| BR-HUB-APP-009 | Título uno | 2026-06-12 | `b3655edbb` | BR-HUB-APP-014 |',
    '| BR-HUB-APP-010 | Título dos | 2026-10-07 | T-246 | — |',
    '| BR-HUB-APP-011 | Título tres | 2026-10-20 | openspec/changes/archive/2026-10-20-x/ | BR-HUB-APP-015, BR-HUB-APP-016 |',
    '',
  ].join('\n');

  const { rows, malformed } = parseTombstoneTable(text);

  assert.deepEqual(malformed, []);
  assert.deepEqual(rows, [
    {
      id: 'BR-HUB-APP-009',
      title: 'Título uno',
      derogatedOn: '2026-06-12',
      change: 'b3655edbb',
      successors: ['BR-HUB-APP-014'],
    },
    {
      id: 'BR-HUB-APP-010',
      title: 'Título dos',
      derogatedOn: '2026-10-07',
      change: 'T-246',
      successors: [],
    },
    {
      id: 'BR-HUB-APP-011',
      title: 'Título tres',
      derogatedOn: '2026-10-20',
      change: 'openspec/changes/archive/2026-10-20-x/',
      successors: ['BR-HUB-APP-015', 'BR-HUB-APP-016'],
    },
  ]);
});

test('parseTombstoneTable: an escaped pipe in the title is unescaped and keeps five cells', () => {
  const text = `${HEADER}\n| BR-HUB-APP-009 | A \\| B | 2026-06-12 | T-1 | — |\n`;

  const { rows, malformed } = parseTombstoneTable(text);

  assert.deepEqual(malformed, []);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'A | B');
});

test('parseTombstoneTable: a row without five cells is reported as malformed, not dropped', () => {
  const text = `${HEADER}\n| BR-HUB-APP-009 | solo | tres |\n`;

  const { rows, malformed } = parseTombstoneTable(text);

  assert.equal(rows.length, 0);
  assert.equal(malformed.length, 1);
  assert.match(malformed[0].text, /BR-HUB-APP-009/);
});

test('parseTombstoneTable: a file with no table returns no rows', () => {
  const { rows, malformed } = parseTombstoneTable('# Lápidas\n\nSin reglas derogadas.\n');

  assert.deepEqual(rows, []);
  assert.deepEqual(malformed, []);
});

function liveRule(id: string, filePath: string): IndexedRule {
  return {
    id,
    title: `Title ${id}`,
    filePath,
    bounded_contexts: ['hub'],
    aggregates: ['hub/app'],
    paths: ['backend/**'],
    keywords: ['k'],
    state: 'active',
    severity: 'blocking',
    last_updated: '2026-01-01',
  };
}

function baseIndex(): CatalogIndex {
  return {
    generatedAt: '2026-01-01T00:00:00.000Z',
    totalFiles: 1,
    totalRules: 1,
    activeRules: 1,
    derogatedRules: 0,
    proposedRules: 0,
    byId: { 'BR-HUB-APP-001': liveRule('BR-HUB-APP-001', 'blueprint/hub/business-rules/app.md') },
    byBoundedContext: { hub: ['BR-HUB-APP-001'] },
    byAggregate: { 'hub/app': ['BR-HUB-APP-001'] },
    byKeyword: { k: ['BR-HUB-APP-001'] },
    byPath: [{ pattern: 'backend/**', ruleIds: ['BR-HUB-APP-001'] }],
  };
}

function tombstoneFile(
  boundedContext: string,
  rows: TombstoneFile['rows'],
): TombstoneFile {
  return {
    relativePath: `blueprint/${boundedContext}/business-rules/_tombstones.md`,
    boundedContext,
    rows,
  };
}

const ROW_009 = {
  id: 'BR-HUB-APP-009',
  title: 'Old rule',
  derogatedOn: '2026-06-12',
  change: 'b3655edbb',
  successors: ['BR-HUB-APP-014'],
};

test('mergeTombstones: a tombstone becomes a byId entry with the derogated shape', () => {
  const merged = mergeTombstones(baseIndex(), [tombstoneFile('hub', [ROW_009])]);

  assert.deepEqual(merged.byId['BR-HUB-APP-009'], {
    id: 'BR-HUB-APP-009',
    title: 'Old rule',
    filePath: 'blueprint/hub/business-rules/_tombstones.md',
    bounded_contexts: ['hub'],
    aggregates: [],
    paths: [],
    keywords: [],
    state: 'derogated',
    severity: '',
    last_updated: '2026-06-12',
    tombstone: {
      derogatedOn: '2026-06-12',
      change: 'b3655edbb',
      successors: ['BR-HUB-APP-014'],
    },
  });
  assert.equal(merged.byId['BR-HUB-APP-001'].tombstone, undefined);
});

test('mergeTombstones: a tombstone stays out of every lookup map', () => {
  const merged = mergeTombstones(baseIndex(), [tombstoneFile('hub', [ROW_009])]);

  assert.deepEqual(merged.byBoundedContext, baseIndex().byBoundedContext);
  assert.deepEqual(merged.byAggregate, baseIndex().byAggregate);
  assert.deepEqual(merged.byKeyword, baseIndex().byKeyword);
  assert.deepEqual(merged.byPath, baseIndex().byPath);
});

test('mergeTombstones: counters include tombstones but totalFiles does not', () => {
  const merged = mergeTombstones(baseIndex(), [tombstoneFile('hub', [ROW_009])]);

  assert.equal(merged.totalRules, 2);
  assert.equal(merged.derogatedRules, 1);
  assert.equal(merged.activeRules, 1);
  assert.equal(merged.proposedRules, 0);
  assert.equal(merged.totalFiles, 1);
});

test('mergeTombstones: a tombstone id equal to a live id throws ID duplicado', () => {
  const clash = { ...ROW_009, id: 'BR-HUB-APP-001' };

  assert.throws(
    () => mergeTombstones(baseIndex(), [tombstoneFile('hub', [clash])]),
    /ID duplicado BR-HUB-APP-001/,
  );
});

test('mergeTombstones: a tombstone id repeated across two tombstones throws ID duplicado', () => {
  assert.throws(
    () =>
      mergeTombstones(baseIndex(), [
        tombstoneFile('hub', [ROW_009]),
        tombstoneFile('iam', [ROW_009]),
      ]),
    /ID duplicado BR-HUB-APP-009/,
  );
});

test('mergeTombstones: the output does not depend on the order of the tombstone files', () => {
  const hub = tombstoneFile('hub', [ROW_009]);
  const iam = tombstoneFile('iam', [{ ...ROW_009, id: 'BR-IAM-ACCOUNT-003' }]);

  const forward = mergeTombstones(baseIndex(), [hub, iam]);
  const reverse = mergeTombstones(baseIndex(), [iam, hub]);

  assert.equal(JSON.stringify(forward), JSON.stringify(reverse));
  assert.deepEqual(Object.keys(forward.byId), [
    'BR-HUB-APP-001',
    'BR-HUB-APP-009',
    'BR-IAM-ACCOUNT-003',
  ]);
});
