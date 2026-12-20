/**
 * TDD guard — every write handler template now emits the OBJECT-FORM
 * `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: '<create|update>' })`
 * unconditionally (mandatory-schema-decorator-operation). The generator no
 * longer branches on whether the aggregate declares a `createOnly` property:
 * the array form `@ApplySchema(<Aggregate>FieldSchema)` never compiles
 * against the updated `@aurorajs.dev/core-back` decorator signature, so no
 * template may emit it, and the emitted decorator line is IDENTICAL for an
 * aggregate that declares `createOnly` and one that does not — the assertion
 * that pins the removal of the generation-time gate.
 */

import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

// Captures the WHOLE `@ApplySchema(...)` call by balancing parens, not just
// the line the opening paren sits on. `render()` never actually produces a
// multi-line call here — `template-engine.ts` applies no formatter, so every
// template emits the decorator on one physical line — but balancing instead
// of matching a single line is defence in depth: a line-only capture would
// silently compare only the `@ApplySchema({` prefix if a call ever did wrap,
// passing regardless of what `operation` each side declares.
function decoratorCall(out: string): string | undefined {
  const marker = '@ApplySchema(';
  const start = out.indexOf(marker);
  if (start === -1) {
    return undefined;
  }

  let depth = 0;
  for (let i = start + marker.length - 1; i < out.length; i++) {
    if (out[i] === '(') {
      depth++;
    } else if (out[i] === ')') {
      depth--;
      if (depth === 0) {
        return out.slice(start, i + 1);
      }
    }
  }

  return undefined;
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

describe('backend codegen — write handlers always declare an explicit operation (mandatory-schema-decorator-operation)', () => {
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

    it('create handler emits the object form with operation: create', () => {
      const out = render(T_CREATE, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include(
        "@ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'create' })",
      );
    });

    it('create-many handler emits the object form with operation: create', () => {
      const out = render(T_CREATE_MANY, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include(
        "@ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'create' })",
      );
    });

    // Renders against CREATE_ONLY_SCHEMA (not NO_FLAG_SCHEMA), bypassing the
    // loader's own generation-time refusal the same way every sibling case
    // in this describe block does — `catalyst generate` never actually
    // reaches this template for a createOnly aggregate that has not excluded
    // "upsert" (the loader rejects the YAML first), but this suite tests the
    // TEMPLATE in isolation.
    it('upsert handler emits the object form with operation: update even when the aggregate declares createOnly', () => {
      const out = render(T_UPSERT, { schema: CREATE_ONLY_SCHEMA });
      expect(out).to.include(
        "@ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'update' })",
      );
    });
  });

  describe('an aggregate without createOnly emits the identical decorator line', () => {
    it('update-by-id handler emits the object form with operation: update', () => {
      const out = render(T_UPDATE_BY_ID, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include("@ApplySchema({ schema: IamTagFieldSchema, operation: 'update' })");
    });

    it('bulk update handler emits the object form with operation: update', () => {
      const out = render(T_UPDATE_MANY, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include("@ApplySchema({ schema: IamTagFieldSchema, operation: 'update' })");
    });

    it('create handler emits the object form with operation: create', () => {
      const out = render(T_CREATE, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include("@ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })");
    });

    it('create-many handler emits the object form with operation: create', () => {
      const out = render(T_CREATE_MANY, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include("@ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })");
    });

    it('upsert handler emits the object form with operation: update', () => {
      const out = render(T_UPSERT, { schema: NO_FLAG_SCHEMA });
      expect(out).to.include("@ApplySchema({ schema: IamTagFieldSchema, operation: 'update' })");
    });
  });

  describe('the gate is gone: identical decorator line regardless of createOnly', () => {
    const cases: Array<{ label: string; tpl: string }> = [
      { label: 'update-by-id', tpl: T_UPDATE_BY_ID },
      { label: 'bulk update', tpl: T_UPDATE_MANY },
      { label: 'create', tpl: T_CREATE },
      { label: 'create-many', tpl: T_CREATE_MANY },
      { label: 'upsert', tpl: T_UPSERT },
    ];

    for (const { label, tpl } of cases) {
      it(`${label} handler: the @ApplySchema line does not depend on createOnly`, () => {
        const withCreateOnly = decoratorCall(render(tpl, { schema: CREATE_ONLY_SCHEMA }));
        const withoutCreateOnly = decoratorCall(render(tpl, { schema: NO_FLAG_SCHEMA }));

        // Both sides must actually emit @ApplySchema — comparing two `undefined`s would
        // pass vacuously if a template stopped emitting the decorator entirely.
        if (withCreateOnly === undefined || withoutCreateOnly === undefined) {
          throw new Error(
            `expected @ApplySchema( to be emitted by both renders for "${label}", got ` +
              `withCreateOnly=${String(withCreateOnly)} withoutCreateOnly=${String(withoutCreateOnly)}`,
          );
        }

        expect(withCreateOnly.replace('ProductionPlanningProductionOrderHeader', 'X')).to.equal(
          withoutCreateOnly.replace('IamTag', 'X'),
        );
      });
    }
  });

  describe('no template emits the array form', () => {
    const allTemplates: Array<{ label: string; tpl: string }> = [
      { label: 'create', tpl: T_CREATE },
      { label: 'create-many', tpl: T_CREATE_MANY },
      { label: 'update-by-id', tpl: T_UPDATE_BY_ID },
      { label: 'bulk update', tpl: T_UPDATE_MANY },
      { label: 'upsert', tpl: T_UPSERT },
    ];

    for (const { label, tpl } of allTemplates) {
      it(`${label} handler never emits @ApplySchema(<Aggregate>FieldSchema) in array form`, () => {
        const out = render(tpl, { schema: NO_FLAG_SCHEMA });
        expect(out).to.not.include('@ApplySchema(IamTagFieldSchema)');
      });
    }
  });
});
