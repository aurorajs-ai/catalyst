import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import type { ParsedFile } from '../_catalog-runtime';
import { parseCatalog } from './parse-catalog';
import { checkTombstones } from './tombstones';

const HEADER = [
  '# Lápidas de hub',
  '',
  '| ID | Título | Derogada | Cambio | Sucesoras |',
  '| -- | ------ | -------- | ------ | --------- |',
].join('\n');

const GOOD_ROW = '| BR-HUB-APP-009 | Old | 2026-06-12 | `b3655edbb` | BR-HUB-APP-014 |';

function repoWith(tombstones: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'br-tombstones-'));
  for (const [bc, content] of Object.entries(tombstones)) {
    mkdirSync(join(root, 'blueprint', bc, 'business-rules'), { recursive: true });
    writeFileSync(join(root, 'blueprint', bc, 'business-rules', '_tombstones.md'), content);
  }
  return root;
}

function aggregate(relativePath: string, rules: Array<{ id: string; state: string }>): ParsedFile {
  return {
    filePath: `/abs/${relativePath}`,
    relativePath,
    frontmatter: {},
    rules: rules.map((rule) => ({
      id: rule.id,
      title: 't',
      state: rule.state,
      severity: 'blocking',
      origin: '',
      body: '',
    })),
  };
}

const withRow = (row: string): string => `${HEADER}\n${row}\n`;

test('a well-formed tombstone file without frontmatter yields no issue and is not parsed as an aggregate', async () => {
  const root = repoWith({ hub: withRow(GOOD_ROW) });
  writeFileSync(
    join(root, 'blueprint', 'hub', 'business-rules', 'app.md'),
    [
      '---',
      'bounded_contexts: [hub]',
      'last_updated: 2026-01-01',
      '---',
      '',
      '# Hub app',
      '',
      '## BR-HUB-APP-001 — Uno',
      '',
      '| Campo | Valor |',
      '| ----- | ----- |',
      '| Estado | `active` |',
      '',
    ].join('\n'),
  );

  const parsed = await parseCatalog({ repoRoot: root });

  assert.deepEqual(
    parsed.map((file) => file.relativePath),
    ['blueprint/hub/business-rules/app.md'],
  );
  assert.deepEqual(checkTombstones(parsed, root), []);
});

test('a rule section that takes a tombstone id names both files', () => {
  const root = repoWith({ hub: withRow(GOOD_ROW) });
  const parsed = [
    aggregate('blueprint/hub/business-rules/app.md', [{ id: 'BR-HUB-APP-009', state: 'active' }]),
  ];

  const issues = checkTombstones(parsed, root);

  assert.equal(issues.length, 1);
  assert.equal(issues[0].ruleId, 'BR-HUB-APP-009');
  assert.match(issues[0].message, /blueprint\/hub\/business-rules\/_tombstones\.md/);
  assert.match(issues[0].message, /blueprint\/hub\/business-rules\/app\.md/);
});

test('a derogated rule section in an aggregate file names the migration script', () => {
  const root = repoWith({});
  const parsed = [
    aggregate('blueprint/hub/business-rules/app.md', [{ id: 'BR-HUB-APP-001', state: 'derogated' }]),
  ];

  const issues = checkTombstones(parsed, root);

  assert.equal(issues.length, 1);
  assert.equal(issues[0].ruleId, 'BR-HUB-APP-001');
  assert.match(issues[0].message, /scripts\/business-rules\/migrate-tombstones\.ts/);
});

test('active and proposed rules in an aggregate file raise nothing', () => {
  const root = repoWith({});
  const parsed = [
    aggregate('blueprint/hub/business-rules/app.md', [
      { id: 'BR-HUB-APP-001', state: 'active' },
      { id: 'BR-HUB-APP-002', state: 'proposed' },
    ]),
  ];

  assert.deepEqual(checkTombstones(parsed, root), []);
});

const MALFORMED: Array<[string, string]> = [
  ['an id that is not a BR identifier', '| HUB-9 | Old | 2026-06-12 | T-1 | — |'],
  ['a non-ISO date', '| BR-HUB-APP-009 | Old | 12/06/2026 | T-1 | — |'],
  ['a change outside the three forms', '| BR-HUB-APP-009 | Old | 2026-06-12 | the hub rename | — |'],
  ['a successor that is not a rule id', '| BR-HUB-APP-009 | Old | 2026-06-12 | T-1 | hub-14 |'],
  ['an empty successors cell', '| BR-HUB-APP-009 | Old | 2026-06-12 | T-1 |  |'],
  ['a row without five cells', '| BR-HUB-APP-009 | Old | 2026-06-12 |'],
];

for (const [label, row] of MALFORMED) {
  test(`a malformed row is an error: ${label}`, () => {
    const root = repoWith({ hub: withRow(row) });

    const issues = checkTombstones([], root);

    assert.equal(issues.length, 1);
    assert.equal(issues[0].file, 'blueprint/hub/business-rules/_tombstones.md');
  });
}

test('the three change forms and several successors are accepted', () => {
  const rows = [
    '| BR-HUB-APP-009 | A | 2026-06-12 | openspec/changes/archive/2026-06-12-x/ | BR-HUB-APP-014, BR-HUB-APP-015 |',
    '| BR-HUB-APP-010 | B | 2026-06-12 | T-246 | — |',
    '| BR-HUB-APP-011 | C | 2026-06-12 | `b3655edbb` | — |',
  ].join('\n');
  const root = repoWith({ hub: withRow(rows) });

  assert.deepEqual(checkTombstones([], root), []);
});

test('a duplicate tombstone id is an error, across files too', () => {
  const root = repoWith({ hub: withRow(GOOD_ROW), iam: withRow(GOOD_ROW) });

  const issues = checkTombstones([], root);

  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /duplicad/i);
});
