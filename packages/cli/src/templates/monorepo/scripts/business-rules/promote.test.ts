import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { applyDerogation, applyNewRuleScaffold, nextSequentialId } from './promote';
import { parseTombstoneTable } from './tombstones';

const FRONTMATTER = '---\nbounded_contexts: [hub]\nlast_updated: 2026-01-01\n---\n\n# Hub app\n\n';

function rule(id: string, title: string): string {
  return [
    `## ${id} — ${title}`,
    '',
    '| Campo | Valor |',
    '| ----- | ----- |',
    '| Estado | `active` |',
    '',
    '### Enunciado',
    '',
    `Texto de ${id}.`,
    '',
  ].join('\n');
}

function fixture(aggregateBody: string, tombstones?: string): { root: string; aggregate: string; tomb: string } {
  const root = mkdtempSync(join(tmpdir(), 'br-promote-'));
  const dir = join(root, 'blueprint', 'hub', 'business-rules');
  mkdirSync(dir, { recursive: true });
  const aggregate = join(dir, 'app.md');
  const tomb = join(dir, '_tombstones.md');
  writeFileSync(aggregate, FRONTMATTER + aggregateBody);
  if (tombstones !== undefined) writeFileSync(tomb, tombstones);
  return { root, aggregate, tomb };
}

const entry = (id: string, title: string) => ({
  id,
  title,
  filePath: 'blueprint/hub/business-rules/app.md',
});

test('deroga removes a middle section and creates the tombstone file with its header', () => {
  const { root, aggregate, tomb } = fixture(
    [rule('BR-HUB-APP-001', 'Uno'), '---\n', rule('BR-HUB-APP-002', 'Dos | pipe'), '---\n', rule('BR-HUB-APP-003', 'Tres')].join('\n'),
  );

  const result = applyDerogation(root, entry('BR-HUB-APP-002', 'Dos | pipe'), '2026-12-01-foo', '2026-12-13');

  assert.deepEqual(result, { status: 'derogated' });
  const after = readFileSync(aggregate, 'utf-8');
  assert.ok(!after.includes('BR-HUB-APP-002'));
  assert.ok(after.includes('## BR-HUB-APP-001 — Uno'));
  assert.ok(after.includes('## BR-HUB-APP-003 — Tres'));
  assert.ok(after.startsWith(FRONTMATTER), 'frontmatter and intro stay untouched');
  const tombText = readFileSync(tomb, 'utf-8');
  assert.match(tombText, /^# Lápidas de hub/);
  assert.deepEqual(parseTombstoneTable(tombText).rows, [
    {
      id: 'BR-HUB-APP-002',
      title: 'Dos | pipe',
      derogatedOn: '2026-12-13',
      change: 'openspec/changes/archive/2026-12-01-foo/',
      successors: [],
    },
  ]);
});

test('deroga of the last rule leaves no dangling separator', () => {
  const { root, aggregate } = fixture(
    [rule('BR-HUB-APP-001', 'Uno'), '---\n', rule('BR-HUB-APP-002', 'Dos')].join('\n'),
  );

  applyDerogation(root, entry('BR-HUB-APP-002', 'Dos'), 'x', '2026-12-13');

  const after = readFileSync(aggregate, 'utf-8');
  assert.ok(after.endsWith('Texto de BR-HUB-APP-001.\n'), JSON.stringify(after.slice(-60)));
});

test('deroga keeps a non-rule section that follows the removed rule', () => {
  const { root, aggregate } = fixture(
    [rule('BR-HUB-APP-001', 'Uno'), '---\n', rule('BR-HUB-APP-002', 'Dos'), '## Reglas movidas\n\nPuntero a otro fichero.\n'].join('\n'),
  );

  applyDerogation(root, entry('BR-HUB-APP-002', 'Dos'), 'x', '2026-12-13');

  const after = readFileSync(aggregate, 'utf-8');
  assert.ok(!after.includes('BR-HUB-APP-002'));
  assert.ok(after.includes('## Reglas movidas\n\nPuntero a otro fichero.'));
});

test('deroga appends to an existing tombstone file after its last row', () => {
  const existing = [
    '# Lápidas de hub',
    '',
    '| ID | Título | Derogada | Cambio | Sucesoras |',
    '| --- | --- | --- | --- | --- |',
    '| BR-HUB-APP-009 | Viejo | 2026-06-12 | `b3655edbb` | — |',
    '',
  ].join('\n');
  const { root, tomb } = fixture(rule('BR-HUB-APP-001', 'Uno'), existing);

  applyDerogation(root, entry('BR-HUB-APP-001', 'Uno'), 'x', '2026-12-13');

  const ids = parseTombstoneTable(readFileSync(tomb, 'utf-8')).rows.map((row) => row.id);
  assert.deepEqual(ids, ['BR-HUB-APP-009', 'BR-HUB-APP-001']);
});

test('deroga of an id that is already a tombstone changes nothing and says so', () => {
  const { root, aggregate, tomb } = fixture(rule('BR-HUB-APP-001', 'Uno'), '# Lápidas\n');
  const before = [readFileSync(aggregate, 'utf-8'), readFileSync(tomb, 'utf-8')];

  const result = applyDerogation(
    root,
    {
      id: 'BR-HUB-APP-009',
      title: 'Viejo',
      filePath: 'blueprint/hub/business-rules/_tombstones.md',
      tombstone: { derogatedOn: '2026-06-12', change: 'T-1', successors: [] },
    },
    'x',
    '2026-12-13',
  );

  assert.deepEqual(result, { status: 'already-derogated' });
  assert.deepEqual([readFileSync(aggregate, 'utf-8'), readFileSync(tomb, 'utf-8')], before);
});

test('nextSequentialId skips a prefix whose highest id is a tombstone', () => {
  const index = {
    byId: {
      'BR-HUB-APP-018': { id: 'BR-HUB-APP-018', filePath: 'a.md', state: 'active', title: '', aggregates: [] },
      'BR-HUB-APP-019': {
        id: 'BR-HUB-APP-019',
        filePath: '_tombstones.md',
        state: 'derogated',
        title: '',
        aggregates: [],
      },
    },
  };

  assert.equal(nextSequentialId('BR-HUB-APP', new Set(), index), 'BR-HUB-APP-020');
});

test('nueva after deroga of the only rule of an aggregate infers the prefix from the index', () => {
  const { root, aggregate } = fixture(rule('BR-HUB-APP-001', 'Unica'));
  const index = {
    byId: {
      'BR-HUB-APP-001': {
        id: 'BR-HUB-APP-001',
        filePath: 'blueprint/hub/business-rules/app.md',
        state: 'active',
        title: 'Unica',
        aggregates: [],
      },
    },
  };
  applyDerogation(root, entry('BR-HUB-APP-001', 'Unica'), '2026-12-01-foo', '2026-12-13');

  const result = applyNewRuleScaffold(
    root,
    { kind: 'nueva', boundedContext: 'hub', aggregate: 'app', title: 'Nueva' },
    index,
    new Set(),
    '2026-12-01-foo',
  );

  assert.deepEqual(
    result.ok && result.ruleId,
    'BR-HUB-APP-002',
    'the derogated id stays reserved, so the next one is 002',
  );
  assert.ok(readFileSync(aggregate, 'utf-8').includes('## BR-HUB-APP-002 — Nueva'));
});
