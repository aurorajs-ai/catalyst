/**
 * TDD guard — form templates must import `ValidationMessagePipe` (canonical,
 * Signal Forms) and NOT `SignalValidationMessagePipe` (old name, pre-rename)
 * when the module has at least one non-boolean EMITTED field
 * (`hasAnyNonBooleanEmittedField`).
 *
 * Covered fixtures:
 *   - `o-auth/scope` — has `code: varchar` (non-boolean). Used for the main
 *     form template.
 *   - `iam/account` — has `email: varchar` (non-boolean). Cross-check for the
 *     main form template.
 *   - `iam/role` — has `name: varchar` plus a many-to-one FK (`permissionId`).
 *     After the embed-template filters out the FK, `name: varchar` remains as
 *     a rendered non-boolean field, so `hasAnyNonBooleanEmittedField` is true
 *     inside the embed.
 *   - `iam/boolean-only` — has only `isActive: boolean` (the FK `permissionId`
 *     carries no widget, so it never emits a control in either template).
 *     `hasAnyNonBooleanEmittedField` is false, so `ValidationMessagePipe`
 *     must be ABSENT; `HlmFieldImports` and `FormField` must still be PRESENT
 *     (the boolean control emits `<hlm-field>` and binds `[formField]`).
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

/** Extract the symbol list from `import { ... } from '@aurora'`. */
function extractAuroraImports(rendered: string): string {
  const match = rendered.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
  expect(match, "@aurora import must be present in the rendered output").to.not.equal(null);
  return match![1];
}

/** Extract the content of `@Component({ ..., imports: [ ... ] })`. */
function extractComponentImports(rendered: string): string {
  const match = rendered.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/);
  expect(match, "@Component imports block must be present in the rendered output").to.not.equal(null);
  return match![1];
}

describe('frontend codegen — canonical ValidationMessagePipe import', () => {
  describe('__module_name__-form.component.ts.eta — non-boolean fields (scope fixture)', () => {
    it('(a) @aurora import contains ValidationMessagePipe (canonical name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.include('ValidationMessagePipe');
      });
    });

    it('(b) @aurora import does NOT contain SignalValidationMessagePipe (old name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.not.include('SignalValidationMessagePipe');
      });
    });

    it('(c) @Component.imports contains ValidationMessagePipe (canonical name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('ValidationMessagePipe');
      });
    });

    it('(d) @Component.imports does NOT contain SignalValidationMessagePipe (old name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.not.include('SignalValidationMessagePipe');
      });
    });
  });

  describe('__module_name__-form.component.ts.eta — non-boolean fields (account fixture)', () => {
    it('(a) @aurora import contains ValidationMessagePipe (canonical name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.include('ValidationMessagePipe');
      });
    });

    it('(b) @aurora import does NOT contain SignalValidationMessagePipe (old name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.not.include('SignalValidationMessagePipe');
      });
    });

    it('(c) @Component.imports contains ValidationMessagePipe (canonical name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('ValidationMessagePipe');
      });
    });

    it('(d) @Component.imports does NOT contain SignalValidationMessagePipe (old name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.not.include('SignalValidationMessagePipe');
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta — non-boolean fields (role fixture)', () => {
    // `iam/role` has `name: varchar` plus `permissionId: id` (many-to-one FK).
    // The embed template filters out the FK, leaving `name` as a rendered
    // non-boolean field — so `hasAnyNonBooleanEmittedField` is true inside the embed.
    it('(a) @aurora import contains ValidationMessagePipe (canonical name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.include('ValidationMessagePipe');
      });
    });

    it('(b) @aurora import does NOT contain SignalValidationMessagePipe (old name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.not.include('SignalValidationMessagePipe');
      });
    });

    it('(c) @Component.imports contains ValidationMessagePipe (canonical name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('ValidationMessagePipe');
      });
    });

    it('(d) @Component.imports does NOT contain SignalValidationMessagePipe (old name)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.not.include('SignalValidationMessagePipe');
      });
    });
  });

  describe('boolean-only fixture — ValidationMessagePipe absent, HlmFieldImports/FormField present', () => {
    it('(a) __module_name__-form.component.ts.eta does NOT import ValidationMessagePipe', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'boolean-only');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(extractAuroraImports(out)).to.not.include('ValidationMessagePipe');
        expect(extractComponentImports(out)).to.not.include('ValidationMessagePipe');
      });
    });

    it('(b) __module_name__-form.component.ts.eta still imports HlmFieldImports and FormField', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'boolean-only');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('HlmFieldImports');
        expect(componentImports).to.include('FormField');
        // Witness: the boolean control genuinely renders.
        expect(out).to.include('signalForm.isActive');
      });
    });

    it('(c) __module_name__-form-embed.component.ts.eta does NOT import ValidationMessagePipe', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'boolean-only');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(extractAuroraImports(out)).to.not.include('ValidationMessagePipe');
        expect(extractComponentImports(out)).to.not.include('ValidationMessagePipe');
      });
    });

    it('(d) __module_name__-form-embed.component.ts.eta still imports HlmFieldImports and FormField', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'boolean-only');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('HlmFieldImports');
        expect(componentImports).to.include('FormField');
        // Witness: the boolean control genuinely renders.
        expect(out).to.include('signalForm.isActive');
      });
    });
  });
});
