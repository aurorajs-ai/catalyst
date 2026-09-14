/**
 * TDD guard — the update-by-id and bulk update handlers of an aggregate
 * declaring at least one `createOnly: true` property emit the OBJECT form
 * `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })`
 * (add-create-only-property-semantics, design D4). Every other handler
 * (create, create-many, upsert) keeps the array form, and an aggregate
 * declaring NO `createOnly` property keeps the array form on every handler —
 * byte-for-byte as before this capability existed.
 *
 * `payloadIndex` is NOT asserted against here: no handler template emits
 * that token in any branch for any schema, so `expect(out).to.not.include(
 * 'payloadIndex')` could never fail and was removed as dead weight — the
 * `@ApplySchema(...)` vs `@ApplySchema({ ... })` shape assertions above
 * already fully specify the array/object-form distinction this suite guards.
 */

import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const T_CREATE = templatePath(
  'backend', '@app', '__module_name__', 'application', 'create',
  '__bounded_context_name__-create-__module_name__.handler.ts.eta',
);
const T_CREATE_MANY = templatePath(
  'backend', '@app', '__module_name__', 'application', 'create',
  '__bounded_context_name__-create-__module_names__.handler.ts.eta',
);
const T_UPSERT = templatePath(
  'backend', '@app', '__module_name__', 'application', 'upsert',
  '__bounded_context_name__-upsert-__module_name__.handler.ts.eta',
);
const T_UPDATE_BY_ID = templatePath(
  'backend', '@app', '__module_name__', 'application', 'update',
  '__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta',
);
const T_UPDATE_MANY = templatePath(
  'backend', '@app', '__module_name__', 'application', 'update',
  '__bounded_context_name__-update-__module_names__.handler.ts.eta',
);

const CREATE_ONLY_SCHEMA = {
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { length: 120, name: 'name', nullable: false, type: 'varchar' },
    { createOnly: true, length: 36, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'production-planning',
  excludedOperations: ['upsert'],
  hasTenant: false,
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

const NO_FLAG_SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('backend codegen — update-handler decorator for createOnly aggregates (add-create-only-property-semantics)', () => {
  describe('an aggregate declaring createOnly', () => {
    it('update-by-id handler emits the object form with operation: update', () => {
      const out = render(T_UPDATE_BY_ID, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include(
        "@ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'update' })",
      );
    });

    it('bulk update handler emits the object form with operation: update', () => {
      const out = render(T_UPDATE_MANY, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include(
        "@ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'update' })",
      );
    });

    it('create handler keeps the array form', () => {
      const out = render(T_CREATE, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include('@ApplySchema(ProductionPlanningProductionOrderHeaderFieldSchema)');
      expect(out).to.not.include("operation: 'update'");
    });

    it('create-many handler keeps the array form', () => {
      const out = render(T_CREATE_MANY, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include('@ApplySchema(ProductionPlanningProductionOrderHeaderFieldSchema)');
      expect(out).to.not.include("operation: 'update'");
    });

    // Renders against CREATE_ONLY_SCHEMA (not NO_FLAG_SCHEMA), bypassing the
    // loader's own generation-time refusal the same way every sibling case
    // in this describe block does — `catalyst generate` never actually
    // reaches this template for a createOnly aggregate that has not excluded
    // "upsert" (the loader rejects the YAML first), but this suite tests the
    // TEMPLATE in isolation. Asserting against a schema with NO createOnly
    // property could never fail if the template started keying its decorator
    // form off `createOnly` by mistake — this schema HAS the flag, so that
    // regression would flip this assertion.
    it('upsert handler keeps the array form even when the aggregate declares createOnly', () => {
      const out = render(T_UPSERT, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include('@ApplySchema(ProductionPlanningProductionOrderHeaderFieldSchema)');
      expect(out).to.not.include("operation: 'update'");
    });
  });

  describe('an aggregate without createOnly is emitted unchanged', () => {
    it('update-by-id handler keeps the array form', () => {
      const out = render(T_UPDATE_BY_ID, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include('@ApplySchema(IamTagFieldSchema)');
      expect(out).to.not.include("operation: 'update'");
    });

    it('bulk update handler keeps the array form', () => {
      const out = render(T_UPDATE_MANY, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include('@ApplySchema(IamTagFieldSchema)');
      expect(out).to.not.include("operation: 'update'");
    });

    it('upsert handler keeps the array form', () => {
      const out = render(T_UPSERT, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include('@ApplySchema(IamTagFieldSchema)');
      expect(out).to.not.include("operation: 'update'");
    });
  });
});
