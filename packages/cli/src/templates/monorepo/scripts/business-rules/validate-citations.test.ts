import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { CatalogIndex } from './types';
import { classifyCitations } from './validate-citations';

const INDEX = {
  byId: {
    'BR-HUB-APP-001': { id: 'BR-HUB-APP-001', state: 'active' },
    'BR-HUB-APP-009': {
      id: 'BR-HUB-APP-009',
      state: 'derogated',
      tombstone: { derogatedOn: '2026-06-12', change: 'T-1', successors: [] },
    },
  },
} as unknown as CatalogIndex;

const cite = (ruleId: string, line: number) => ({ ruleId, filePath: '/f.ts', line });

test('a citation to a tombstone id is resolved, not an orphan', () => {
  const { orphans, cited } = classifyCitations([cite('BR-HUB-APP-009', 1)], INDEX);

  assert.deepEqual(orphans, []);
  assert.ok(cited.has('BR-HUB-APP-009'));
});

test('a citation to an unknown id is an orphan', () => {
  const unknown = cite('BR-HUB-APP-999', 7);

  const { orphans, cited } = classifyCitations([cite('BR-HUB-APP-001', 1), unknown], INDEX);

  assert.deepEqual(orphans, [unknown]);
  assert.deepEqual([...cited], ['BR-HUB-APP-001']);
});
