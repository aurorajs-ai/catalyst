/**
 * TDD guard — a `createOnly: true` property is rendered and validated
 * normally in the generated form (control, model entry, validators, layout),
 * but the SAME emitted component disables it in `edit` mode via the form
 * library's `disabled()` primitive and omits its key from the `save` payload
 * in `edit` mode (add-create-only-property-semantics).
 *
 * Fixture: `__fixtures__/cliter/iam/create-only-widget.aurora.yaml` — `code`
 * (varchar, non-nullable, createOnly), plus a plain `name` control and a
 * many-to-one FK (required by the form-embed template, SPEC-15).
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

describe('frontend codegen — createOnly property locked in edit mode (add-create-only-property-semantics)', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('renders the control and declares it in the model type and initializer', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.match(/\bcode\s*:\s*string/);
        expect(out).to.include('init?.code');
      });
    });

    it('carries the required validator for the non-nullable createOnly property', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('required(path.code)');
      });
    });

    it('renders the visual required marker and aria-required on the createOnly control (spec-conformity P5)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // Split on every field's opening tag so the block under test is the
        // ONE belonging to `code` — the fixture's other required field
        // (`name`) also carries the same marker, so a naive substring/regex
        // match against the whole output would pass even if `code` itself
        // lacked it.
        const codeFieldBlock = out.split('<hlm-field').find((block) => block.includes('id="code"'));
        expect(codeFieldBlock, 'the code field block must be present').to.exist;
        expect(codeFieldBlock).to.include('aria-required="true"');
        expect(codeFieldBlock).to.match(/text-xs">\*<\/span>/);
      });
    });

    it('emits disabled() on the createOnly path, conditioned on the transport mode (falling back to route mode)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          "disabled(path.code, { when: () => (this.transportMode() ?? this.mode()) === 'edit' });",
        );
      });
    });

    it('imports disabled from @angular/forms/signals even without i18n', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.match(/import\s*\{[^}]*\bdisabled\b[^}]*\}\s*from\s*'@angular\/forms\/signals'/);
      });
    });

    it('omits the createOnly key from the save payload in edit mode, keeps it in new mode, and never nulls it', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The emitted submit() destructures `code` out of the model and
        // conditions its re-inclusion on the transport mode (falling back
        // to the route mode) — never sets it to null/undefined explicitly.
        // Scoped to the payload branch itself (not a substring already
        // proven elsewhere by the disabled() assertion above), so deleting
        // this branch would fail the test even if disabled() still matched.
        expect(out).to.match(/const \{ code, \.\.\.\w+ \} = this\.model\(\);/);
        expect(out).to.match(
          /this\.save\.emit\(\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' \? \w+ : this\.model\(\)\)/,
        );
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta (SPEC-15)', () => {
    it('applies the same disabling and payload exclusion as the standalone form', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.include(
          "disabled(path.code, { when: () => (this.transportMode() ?? this.mode()) === 'edit' });",
        );
        expect(out).to.match(/const \{ code, \.\.\.\w+ \} = this\.model\(\);/);
        expect(out).to.match(
          /\.\.\.\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' \? \w+ : this\.model\(\)\),/,
        );
      });
    });
  });

  describe('embedded-i18n aggregate with a SEPARATE createOnly property — transport mode diverges from route mode', () => {
    // Fixture: `iam/create-only-embedded-i18n` — embedded `isI18n` field
    // (`name`) plus an unrelated non-i18n `createOnly` field (`code`).
    // Creating the FIRST translation of an existing row travels as an
    // UPDATE even though the route mode is 'new' (see
    // __module_name__-detail.component.ts.eta's `effectiveMode` and
    // view-frame.eta's `[transportMode]` binding) — the form must gate the
    // createOnly omission on that transport signal, never on the route
    // mode alone, or the update mutation receives a key its input no
    // longer declares.
    it('declares an optional transportMode input distinct from the required route mode', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-embedded-i18n');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include("readonly mode = input.required<'new' | 'edit'>();");
        expect(out).to.include("readonly transportMode = input<'new' | 'edit'>();");
      });
    });

    it('gates both the disabled() call and the payload omission on transportMode, falling back to mode()', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-embedded-i18n');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          "disabled(path.code, { when: () => (this.transportMode() ?? this.mode()) === 'edit' });",
        );
        // The createOnly field is also NOT i18n itself, so its omission is
        // decided on the createOnlyNonI18nFields branch (rest, not the
        // model directly) — pin that branch specifically, since the
        // embedded-i18n branch of submit() differs textually from the
        // plain-aggregate branch asserted above.
        expect(out).to.match(
          /\.\.\.\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' \? createOnlyRest : rest\),/,
        );
      });
    });
  });

  describe('the disabled import gate matches the set that actually emits controls (regression guard)', () => {
    // Fixture: `iam/create-only-one-to-many` declares its ONLY createOnly
    // property on a one-to-many relation. `getFormGroupFieldsProperties`
    // (the WIDER set) does not filter relationship type at all, but
    // `isAllowProperty` (the set the control-emission loop actually uses)
    // defaults `allowOneToManyRelationShip` to false — so this field is
    // counted by the import gate's OLD, wider check but never reaches
    // `emittedFields`/`createOnlyFields`, which would import `disabled` with
    // no call to it: an unused import in the generated file.
    it('imports no unused "disabled" when the only createOnly property is a one-to-many relation filtered out of the emitted controls', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-one-to-many');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.match(/import\s*\{[^}]*\bdisabled\b[^}]*\}\s*from\s*'@angular\/forms\/signals'/);
        expect(out).to.not.include('disabled(');
      });
    });
  });

  describe('an aggregate without a createOnly property is emitted unchanged', () => {
    it('the plain-widget fixture keeps the unconditional save.emit(this.model())', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('this.save.emit(this.model() as unknown as');
        expect(out).to.not.include('disabled(path.name');
      });
    });
  });
});
