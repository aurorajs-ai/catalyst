/**
 * Backend codegen — @app module barrel re-exports the internal payload
 * types type-only (non-editable-field-codegen, design.md D7, tasks.md 3.5).
 *
 * The re-export MUST be `export type { ... }` (not a bare `export { ... }`)
 * so it adds no runtime require to the barrel graph — the module's own
 * precedent for why that matters is documented on the `provision` handler,
 * which imports its cross-module service by deep path specifically to avoid
 * a barrel import cycle (HR-BARRELS-001, design.md D7).
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const INDEX_TPL = templatePath('backend', '@app', '__module_name__', 'index.ts.eta');

const READONLY_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { length: 120, name: 'name', nullable: false, type: 'varchar' },
    {
      enumOptions: ['PENDING', 'DONE'],
      name: 'status',
      nullable: false,
      readOnly: true,
      type: 'enum',
    },
  ],
  boundedContextName: 'production-planning',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('backend codegen — @app barrel re-exports the readonly payload types (type-only)', () => {
  it('re-exports all three payload types TYPE-ONLY from the payload-types file', () => {
    const rendered = render(INDEX_TPL, { schema: READONLY_SCHEMA });

    expect(rendered).to.match(
      /export type \{[^}]*ProductionPlanningCreateProductionOrderHeaderPayload[^}]*\} from '\.\/application\/production-planning-production-order-header\.payload-types\.js'/,
    );
    expect(rendered).to.include('ProductionPlanningUpdateProductionOrderHeaderByIdPayload');
    expect(rendered).to.include('ProductionPlanningUpdateProductionOrderHeadersPayload');
  });

  it('does NOT emit a bare (runtime) export for the payload types', () => {
    const rendered = render(INDEX_TPL, { schema: READONLY_SCHEMA });

    expect(rendered).to.not.match(/^export \{[^}]*Payload[^}]*\} from/m);
  });

  it('emits no payload-types re-export at all for an aggregate without readonly properties', () => {
    const rendered = render(INDEX_TPL, { schema: PLAIN_SCHEMA });

    expect(rendered).to.not.include('payload-types');
    expect(rendered).to.not.include('Payload');
  });
});
