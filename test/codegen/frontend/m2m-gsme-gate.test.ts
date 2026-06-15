/**
 * Regression guard — grid-select-multiple-elements m2m MUST NOT emit a
 * `<singularName>Ids` FormControl in the form component.
 *
 * Background: `grid-select-multiple-elements` is disabled at codegen — the pivot
 * manager lives in the detail shell, NOT in the form. Emitting a `permissionIds`
 * control in the form is a phantom that breaks type-checking and bundle integrity.
 *
 * Two sides of the gate are tested:
 *   1. m2m with widget.type === 'grid-select-multiple-elements'
 *      → MUST NOT appear in the model type or the defaults initializer.
 *   2. m2m with widget.type === 'multiple-select' (a valid m2m select variant)
 *      → MUST still appear in the model type and the defaults initializer.
 *
 * Fixture: `test/codegen/frontend/__fixtures__/cliter/iam/role-with-gsme.aurora.yaml`
 * (a minimal IamRoleWithGsme schema with both a GSME and a multiple-select m2m).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — m2m gate: grid-select-multiple-elements excluded from form', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('(a) does NOT emit permissionIds in model type for grid-select-multiple-elements m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // permissionIds must not appear in the linkedSignal model type block
        expect(out).to.not.include('permissionIds');
      });
    });

    it('(b) does NOT emit permissionIds in the defaults initializer for grid-select-multiple-elements m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The flatMap projection for m2m must not be emitted for permissions
        expect(out).to.not.include('init?.permissions');
      });
    });

    it('(c) STILL emits tagIds in model type for multiple-select m2m (valid variant)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // tagIds must be present in the linkedSignal model type block
        expect(out).to.include('tagIds');
      });
    });

    it('(d) STILL emits tagIds flatMap projection in defaults initializer for multiple-select m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The flatMap projection for m2m must be emitted for tags
        expect(out).to.include('init?.tags');
      });
    });

    // Finding 2: the signalFormValidatorNames gate must also exclude GSME.
    // Fixture: role-with-gsme-nonnullable — only field contributing validators is
    // the non-nullable GSME (name is nullable:true with no length constraints).
    // With the OLD gate, minLength leaks into the @angular/forms/signals import
    // even though the control itself is excluded. After the fix, minLength must
    // not appear — the GSME has no control to validate.
    it('(e) NON-NULLABLE GSME m2m does NOT leak minLength into the @angular/forms/signals import', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // minLength is uniquely contributed by a non-nullable m2m field in this
        // fixture (the only other field, name, is nullable:true with no length).
        // It must NOT appear in the @angular/forms/signals import line because
        // the GSME control is excluded from the form entirely.
        const signalsImportLine = out
          .split('\n')
          .find(line => line.includes('@angular/forms/signals')) ?? '';
        expect(signalsImportLine).to.not.include('minLength');
      });
    });
  });
});
