import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ruleViewLines } from './check-core';
import type { IndexedRule } from './types';

const LIVE: IndexedRule = {
  id: 'BR-HUB-APP-001',
  title: 'Live rule',
  filePath: 'blueprint/hub/business-rules/app.md',
  bounded_contexts: ['hub', 'iam'],
  aggregates: ['hub/app'],
  paths: ['backend/a/**', 'backend/b/**'],
  keywords: [],
  state: 'active',
  severity: 'blocking',
  last_updated: '2026-01-01',
};

test('ruleViewLines for a live rule keeps the exact output of br:check <id>', () => {
  assert.deepEqual(ruleViewLines(LIVE), [
    'BR-HUB-APP-001 — Live rule\n',
    '  state:      active',
    '  severity:   blocking',
    '  BCs:        hub, iam',
    '  Aggregates: hub/app',
    '  Paths:',
    '    - backend/a/**',
    '    - backend/b/**',
    '  Last updated: 2026-01-01',
    '  File: blueprint/hub/business-rules/app.md',
  ]);
});

test('ruleViewLines for a tombstone prints state, date, change, successors and file', () => {
  const tombstone: IndexedRule = {
    ...LIVE,
    id: 'BR-HUB-APP-009',
    title: 'Old rule',
    filePath: 'blueprint/hub/business-rules/_tombstones.md',
    aggregates: [],
    paths: [],
    state: 'derogated',
    severity: '',
    last_updated: '2026-06-12',
    tombstone: {
      derogatedOn: '2026-06-12',
      change: 'b3655edbb',
      successors: ['BR-HUB-APP-014', 'BR-HUB-APP-015'],
    },
  };

  assert.deepEqual(ruleViewLines(tombstone), [
    'BR-HUB-APP-009 — Old rule\n',
    '  state:      derogated',
    '  Derogada:   2026-06-12',
    '  Cambio:     b3655edbb',
    '  Sucesoras:  BR-HUB-APP-014, BR-HUB-APP-015',
    '  File: blueprint/hub/business-rules/_tombstones.md',
  ]);
});

test('ruleViewLines for a tombstone without successors shows a dash', () => {
  const retired: IndexedRule = {
    ...LIVE,
    state: 'derogated',
    tombstone: { derogatedOn: '2026-06-12', change: 'T-1', successors: [] },
  };

  assert.ok(ruleViewLines(retired).includes('  Sucesoras:  —'));
});
