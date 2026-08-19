/**
 * TDD guard — the create-batch service must never emit an empty import group.
 *
 * `importManager` (`src/generator/utils/code-gen.ts`) emits one `import { … }`
 * line per grouped path, regardless of how many items land in that group —
 * pushing `{ items: [], path: '@api/graphql' }` produces a literal
 * `import {} from '@api/graphql';` in the generated service.
 *
 * The create-batch template's inline-ternary `items:` expression for the
 * `@api/graphql` group collapses to `[]` for a non-i18n aggregate that
 * declares at least one `readonly: true` property: `isI18nTable` is false (so
 * the i18n `base` seed is `[]`) and `hasReadonly` is true (so the
 * create-input name is never appended) — nothing is ever pushed for that
 * path, yet the group entry itself is still created. `production-order-header`
 * masks this today only because it excludes `createBatch`; the operation is
 * on by DEFAULT, so the next readonly aggregate that keeps it ships the
 * empty import.
 *
 * The singular create service shares the same inline-ternary SHAPE — this
 * file proves it is NOT affected (its `@api/graphql` group always carries
 * `it.schema.aggregateName`, readonly or not) so a regression there is
 * caught too.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { Property } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const APP_MODULE_DIR = path.join(getTemplatesDir(), 'backend', '@app', '__module_name__');

const TEMPLATE_CREATE = path.join(
  APP_MODULE_DIR,
  'application',
  'create',
  '__bounded_context_name__-create-__module_name__.service.ts.eta',
);
const TEMPLATE_CREATE_BATCH = path.join(
  APP_MODULE_DIR,
  'application',
  'create',
  '__bounded_context_name__-create-__module_names__.service.ts.eta',
);

const EMPTY_IMPORT_PATTERN = /import\s*\{\s*\}\s*from\s*'@api\/graphql';/;

const READONLY_SCHEMA_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { length: 120, name: 'name', nullable: false, type: 'varchar' },
  {
    enumOptions: ['PENDING', 'DONE'],
    name: 'status',
    nullable: false,
    readonly: true,
    type: 'enum',
  },
  { length: 36, name: 'code', nullable: true, readonly: true, type: 'varchar' },
];

// Non-i18n, readonly-declaring aggregate — the exact condition that collapses
// the create-batch `@api/graphql` import group to an empty array.
const READONLY_SCHEMA = {
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: READONLY_SCHEMA_PROPERTIES,
  boundedContextName: 'production-planning',
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

describe('backend codegen — readonly aggregate never emits an empty @api/graphql import', () => {
  it('create-batch service does not emit `import {} from \'@api/graphql\';`', () => {
    const out = render(TEMPLATE_CREATE_BATCH, { schema: READONLY_SCHEMA });

    expect(out).to.not.match(EMPTY_IMPORT_PATTERN);
  });

  it('create (singular) service does not emit an empty @api/graphql import either (same inline-ternary shape, not actually affected)', () => {
    const out = render(TEMPLATE_CREATE, { schema: READONLY_SCHEMA });

    expect(out).to.not.match(EMPTY_IMPORT_PATTERN);
  });
});
