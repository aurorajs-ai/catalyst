/**
 * TDD guard — a `readonly: true` property is emitted NOWHERE in the generated
 * form (non-editable-field-codegen, Phase A2, tasks.md §2).
 *
 * The generator runs THREE passes over `aggregateProperties`:
 *   - RENDER  (`getFormDetailFieldsProperties`) — decides the markup
 *   - MODEL   (`getFormGroupFieldsProperties`)  — feeds `emittedFields`,
 *     which derives the model TYPE, the `default`, and the `validators`
 *   - the two validator dialects (`getValidators`/`getSignalFormValidators`)
 *
 * Before this change only the RENDER pass excluded anything
 * (`widget.isDetailHidden`) — the MODEL pass emitted type/init/validators for
 * ANY property, including one with no control at all. This is the exact
 * "orphan validator on a hand-removed control" bug design.md documents.
 *
 * Fixture: `__fixtures__/blueprint/iam/readonly-widget.module.yaml` —
 * `status` (enum, non-nullable, readonly) and `code` (varchar, nullable,
 * readonly), plus a plain `name` control and a many-to-one FK (required by
 * the form-embed template, SPEC-15).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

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
const TEMPLATE_FORM_EMBED =
  'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — readonly property emitted nowhere in the form (non-editable-field-codegen)', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('does not render markup (no <hlm-field>/label/control/error) for either readonly property', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // Neither the enum trigger buttonId nor the varchar input name should appear.
        expect(out).to.not.include('buttonId="status"');
        expect(out).to.not.include('formField]="signalForm.status"');
        expect(out).to.not.include('formField]="signalForm.code"');
        // No i18n label key for either field should be emitted at all.
        expect(out).to.not.include("iam.readonly-widget.Status");
        expect(out).to.not.include("iam.readonly-widget.Code");
      });
    });

    it('does not declare either readonly property in the model type or initializer', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.match(/\bstatus\s*:/);
        expect(out).to.not.match(/\bcode\s*:/);
        expect(out).to.not.include('init?.status');
        expect(out).to.not.include('init?.code');
      });
    });

    it('does not emit any validator for either readonly property (the orphan-validator regression)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('path.status');
        expect(out).to.not.include('path.code');
      });
    });

    it('still renders the plain required control (name) untouched', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('name: string');
        expect(out).to.include('required(path.name)');
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta (SPEC-15)', () => {
    it('applies the same exclusion: no markup, no model entry, no validators for either readonly property', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.not.include('buttonId="status"');
        expect(out).to.not.include('formField]="signalForm.status"');
        expect(out).to.not.include('formField]="signalForm.code"');
        expect(out).to.not.match(/\bstatus\s*:/);
        expect(out).to.not.match(/\bcode\s*:/);
        expect(out).to.not.include('path.status');
        expect(out).to.not.include('path.code');
      });
    });
  });
});
