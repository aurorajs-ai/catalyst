import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildHumanIndex } from './build-index';
import type { CatalogIndex, IndexedRule } from './types';

const OPTS = { title: 'Business Rules — Index', generateCmd: 'br:generate' };

const LIVE: IndexedRule = {
  id: 'BR-HUB-APP-001',
  title: 'Live rule',
  filePath: 'blueprint/hub/business-rules/app.md',
  bounded_contexts: ['hub'],
  aggregates: ['hub/app'],
  paths: [],
  keywords: [],
  state: 'active',
  severity: 'blocking',
  last_updated: '2026-01-01',
};

const TOMBSTONE: IndexedRule = {
  id: 'BR-HUB-APP-009',
  title: 'Old | rule',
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
    successors: ['BR-HUB-APP-001', 'BR-HUB-APP-002'],
  },
};

function indexOf(rules: IndexedRule[], derogated: number): CatalogIndex {
  return {
    generatedAt: '2026-01-01T00:00:00.000Z',
    totalFiles: 1,
    totalRules: rules.length,
    activeRules: rules.length - derogated,
    derogatedRules: derogated,
    proposedRules: 0,
    byId: Object.fromEntries(rules.map((rule) => [rule.id, rule])),
    byBoundedContext: {},
    byAggregate: {},
    byKeyword: {},
    byPath: [],
  };
}

test('buildHumanIndex without tombstones keeps the exact catalog output', () => {
  const output = buildHumanIndex(indexOf([LIVE], 0), OPTS);

  assert.equal(
    output,
    [
      '# Business Rules — Index',
      '',
      '> Generado automáticamente. **No editar a mano**. Regenera con `pnpm br:generate`.',
      '',
      '- Generado: `2026-01-01T00:00:00.000Z`',
      '- Reglas totales: **1**',
      '  - Activas: 1',
      '  - Derogadas: 0',
      '  - Propuestas: 0',
      '- Archivos: 1',
      '',
      '## Catálogo',
      '',
      '| ID | Título | BCs | Agregados | Estado | Severidad | Last updated | Archivo |',
      '| -- | ------ | --- | --------- | ------ | --------- | ------------ | ------- |',
      '| `BR-HUB-APP-001` | Live rule | hub | app | `active` | `blocking` | 2026-01-01 | [link](../../blueprint/hub/business-rules/app.md) |',
      '',
    ].join('\n'),
  );
});

test('buildHumanIndex lists tombstones in their own table, outside the catalog table', () => {
  const output = buildHumanIndex(indexOf([LIVE, TOMBSTONE], 1), OPTS);
  const [catalogPart, tombstonePart] = output.split('## Lápidas');

  assert.ok(tombstonePart, 'the Lápidas section must exist');
  assert.ok(!catalogPart.includes('BR-HUB-APP-009'), 'a tombstone must not be in the catalog table');
  assert.ok(catalogPart.includes('BR-HUB-APP-001'));
  assert.ok(tombstonePart.includes('| ID | Título | Derogada | Cambio | Sucesoras | Archivo |'));
  assert.ok(
    tombstonePart.includes(
      '| `BR-HUB-APP-009` | Old \\| rule | 2026-06-12 | `b3655edbb` | BR-HUB-APP-001, BR-HUB-APP-002 | [link](../../blueprint/hub/business-rules/_tombstones.md) |',
    ),
  );
});

test('buildHumanIndex shows a dash for a tombstone without successors', () => {
  const retired: IndexedRule = {
    ...TOMBSTONE,
    tombstone: { derogatedOn: '2026-06-12', change: 'T-12', successors: [] },
  };

  const output = buildHumanIndex(indexOf([retired], 1), OPTS);

  assert.ok(output.includes('| 2026-06-12 | `T-12` | — | [link]'));
});
