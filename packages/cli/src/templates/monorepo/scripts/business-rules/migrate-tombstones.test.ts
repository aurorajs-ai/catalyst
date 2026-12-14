import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { extractDerogation, migrateCatalog } from './migrate-tombstones';
import { parseTombstoneTable } from './tombstones';

// Notes copied from the real catalog (blueprint/automation and blueprint/hub).
const NOTE_TASK =
  'Derogada el 2026-11-07 (Backlog T-368). Reemplazada por **BR-AUTOMATION-STATE-MACHINE-010**. Razón: la máquina deja de buscarse solo por `entityType`; el registro la busca por `entityType` + `field` (BR-AUTOMATION-STATE-MACHINE-009), así que una entidad puede registrar varias. La regla se conserva como entrada histórica; su identificador no se reutiliza.';
const NOTE_ARCHIVE =
  'Derogada el 2026-10-19 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.';
const NOTE_COMMIT =
  'Derogada el 2026-06-12 (commit `b3655edbb`). Reemplazada por **BR-HUB-APP-014**. La regla se conserva como entrada histórica; su identificador no se reutiliza.';
const NOTE_NO_CHANGE =
  'Derogada el 2026-06-12. Reemplazada por **BR-HUB-APP-014**. La regla se conserva como entrada histórica; su identificador no se reutiliza.';

test('extractDerogation: date is the first ISO date of the note', () => {
  const row = extractDerogation('BR-X-001', NOTE_ARCHIVE);

  assert.equal('derogatedOn' in row && row.derogatedOn, '2026-10-19');
});

test('extractDerogation: change is the archive path, else T-<n>, else the commit', () => {
  const archive = extractDerogation('BR-X-001', NOTE_ARCHIVE);
  const task = extractDerogation('BR-X-001', NOTE_TASK);
  const commit = extractDerogation('BR-X-001', NOTE_COMMIT);

  assert.equal('change' in archive && archive.change, 'openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/');
  assert.equal('change' in task && task.change, 'T-368');
  assert.equal('change' in commit && commit.change, 'b3655edbb');
});

test('extractDerogation: successors are the other rule ids named, without repeats or the rule itself', () => {
  const task = extractDerogation('BR-AUTOMATION-STATE-MACHINE-004', NOTE_TASK);
  const none = extractDerogation('BR-X-001', NOTE_ARCHIVE);

  assert.deepEqual('successors' in task && task.successors, [
    'BR-AUTOMATION-STATE-MACHINE-010',
    'BR-AUTOMATION-STATE-MACHINE-009',
  ]);
  assert.deepEqual('successors' in none && none.successors, []);
});

test('extractDerogation: a note that names no change is unresolved', () => {
  const result = extractDerogation('BR-HUB-APP-009', NOTE_NO_CHANGE);

  assert.ok('unresolved' in result);
  assert.match(result.unresolved, /cambio/);
});

const rule = (id: string, state: string, note?: string): string =>
  [
    `## ${id} — Título de ${id}`,
    '',
    '| Campo | Valor |',
    '| ----- | ----- |',
    `| Estado | \`${state}\` |`,
    '| Severidad | `blocking` |',
    '',
    '### Enunciado',
    '',
    'Texto.',
    '',
    ...(note ? ['### Derogación', '', note, ''] : []),
  ].join('\n');

function aggregateFile(sections: string[]): string {
  return [
    '---',
    'bounded_contexts: [hub]',
    'aggregates: [hub/app]',
    'paths: []',
    'keywords: []',
    'last_updated: 2026-01-01',
    '---',
    '',
    '# Hub app',
    '',
    sections.join('---\n\n'),
  ].join('\n');
}

function repoWith(content: string): { root: string; aggregate: string; tomb: string } {
  const root = mkdtempSync(join(tmpdir(), 'br-migrate-'));
  const dir = join(root, 'blueprint', 'hub', 'business-rules');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(root, 'package.json'), '{"name":"aurora-catalyst"}');
  writeFileSync(join(dir, 'app.md'), content);
  return { root, aggregate: join(dir, 'app.md'), tomb: join(dir, '_tombstones.md') };
}

test('migrateCatalog moves resolvable rules, leaves the unresolvable one and reports it', async () => {
  const { root, aggregate, tomb } = repoWith(
    aggregateFile([
      rule('BR-HUB-APP-001', 'derogated', NOTE_TASK),
      rule('BR-HUB-APP-002', 'active'),
      rule('BR-HUB-APP-003', 'derogated', NOTE_NO_CHANGE),
      rule('BR-HUB-APP-004', 'derogated', NOTE_ARCHIVE),
    ]),
  );

  const report = await migrateCatalog(root);

  const after = readFileSync(aggregate, 'utf-8');
  assert.ok(!after.includes('## BR-HUB-APP-001'));
  assert.ok(!after.includes('## BR-HUB-APP-004'));
  assert.ok(after.includes('## BR-HUB-APP-002'), 'the active rule stays');
  assert.ok(after.includes('## BR-HUB-APP-003'), 'the unresolvable rule stays in place');
  assert.deepEqual(
    report.moved.map((m) => m.row.id),
    ['BR-HUB-APP-001', 'BR-HUB-APP-004'],
  );
  assert.deepEqual(
    report.unresolved.map((u) => u.id),
    ['BR-HUB-APP-003'],
  );
  assert.deepEqual(
    parseTombstoneTable(readFileSync(tomb, 'utf-8')).rows.map((r) => r.id),
    ['BR-HUB-APP-001', 'BR-HUB-APP-004'],
  );
});

test('migrateCatalog on a catalog without derogated sections changes nothing', async () => {
  const clean = aggregateFile([rule('BR-HUB-APP-001', 'active'), rule('BR-HUB-APP-002', 'proposed')]);
  const { root, aggregate, tomb } = repoWith(clean);

  const report = await migrateCatalog(root);

  assert.deepEqual(report.moved, []);
  assert.deepEqual(report.unresolved, []);
  assert.equal(readFileSync(aggregate, 'utf-8'), clean);
  assert.ok(!existsSync(tomb));
});
