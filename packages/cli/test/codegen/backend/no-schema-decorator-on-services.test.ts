/**
 * TDD guard — no generated write SERVICE ever carries a schema decorator
 * (non-editable-field-codegen, design.md D13/D16, readonly-property-semantics
 * requirement "No generated service carries a schema decorator").
 *
 * This is the codegen-side half of the guarantee that
 * `packages/core-back/src/modules/type-handlers/decorators/decorators.spec.ts`
 * proves at the library level: `@ApplySchema`/`@Sanitize` decorate HANDLERS
 * only, never SERVICES, so the backend's own lifecycle cascades (which call
 * services directly) never cross the runtime rejection. Nothing here tested
 * that codegen-side half before this file — grepping `packages/cli/test` for
 * `ApplySchema`/`Sanitize` previously only matched handler-side assertions in
 * `payload-first-auth-arg-order.test.ts`.
 *
 * Renders all SIX write-service templates (create, create-batch, upsert,
 * update-by-id, update-many, update-and-increment) against a schema that
 * DOES declare a readonly property — the exact condition design.md D16 warns
 * a future "make it consistent" refactor might target — and asserts none of
 * them contains `@ApplySchema` or `@Sanitize`.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { Property } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const APP_MODULE_DIR = path.join(getTemplatesDir(), 'backend', '@app', '__module_name__');

function servicePath(operation: string, fileName: string): string {
  return path.join(APP_MODULE_DIR, 'application', operation, fileName);
}

const SERVICE_TEMPLATES: Array<{ label: string; tpl: string }> = [
  {
    label: 'create',
    tpl: servicePath('create', '__bounded_context_name__-create-__module_name__.service.ts.eta'),
  },
  {
    label: 'create-batch',
    tpl: servicePath('create', '__bounded_context_name__-create-__module_names__.service.ts.eta'),
  },
  {
    label: 'upsert',
    tpl: servicePath('upsert', '__bounded_context_name__-upsert-__module_name__.service.ts.eta'),
  },
  {
    label: 'update-by-id',
    tpl: servicePath('update', '__bounded_context_name__-update-__module_name__-by-id.service.ts.eta'),
  },
  {
    label: 'update-many',
    tpl: servicePath('update', '__bounded_context_name__-update-__module_names__.service.ts.eta'),
  },
  {
    label: 'update-and-increment',
    tpl: servicePath('update', '__bounded_context_name__-update-and-increment-__module_names__.service.ts.eta'),
  },
];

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

const READONLY_SCHEMA = {
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: READONLY_SCHEMA_PROPERTIES,
  boundedContextName: 'production-planning',
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

describe('backend codegen — no generated write service carries a schema decorator (readonly-property-semantics)', () => {
  for (const { label, tpl } of SERVICE_TEMPLATES) {
    it(`${label} service: neither @ApplySchema nor @Sanitize is emitted`, () => {
      const out = render(tpl, { schema: READONLY_SCHEMA });

      expect(out, `${label} service must never carry @ApplySchema`).to.not.include('@ApplySchema');
      expect(out, `${label} service must never carry @Sanitize`).to.not.include('@Sanitize');
    });
  }
});
