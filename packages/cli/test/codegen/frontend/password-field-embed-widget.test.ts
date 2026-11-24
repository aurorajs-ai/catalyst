/**
 * TDD guard — T-106: `<aurora-password-input>` widget emission on the EMBED
 * form variant (`__module_name__-form-embed.component.ts.eta`).
 *
 * Bug: the embed template never declared `hasPasswordField`, so a `password`
 * property compiled a form that used `<aurora-password-input>` /
 * `<au-hlm-password-strength>` (form-body.eta dispatches identically for both
 * variants) without importing either component, and without the
 * `passwordRules` member the strength meter binds. The standalone form
 * template (`__module_name__-form.component.ts.eta`) already has all three —
 * see `password-field-widget.test.ts`. This test mirrors that coverage for
 * the embed variant so the two can never drift again.
 *
 * Fixture: `test/codegen/frontend/__fixtures__/blueprint/iam/credential-embed.module.yaml`
 * (`name: varchar` + `password: password` + a many-to-one FK, required for
 * the embed template to render at all).
 *
 * Run: pnpm exec mocha --forbid-only "test/codegen/frontend/password-field-embed-widget.test.ts"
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

const TEMPLATE_FORM_EMBED =
  'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';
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

describe('frontend codegen — password-field widget on the embed form (T-106)', () => {
  it('(AC1) @aurora import contains AuroraPasswordInput and HlmPasswordStrength', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'credential-embed');
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

      const auroraImports = extractAuroraImports(out);
      expect(auroraImports).to.include('AuroraPasswordInput');
      expect(auroraImports).to.include('HlmPasswordStrength');
    });
  });

  it('(AC1) @Component.imports contains AuroraPasswordInput and HlmPasswordStrength', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'credential-embed');
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

      const componentImports = extractComponentImports(out);
      expect(componentImports).to.include('AuroraPasswordInput');
      expect(componentImports).to.include('HlmPasswordStrength');
    });
  });

  it('(AC2) declares the passwordRules member the strength meter binds', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'credential-embed');
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

      expect(out).to.include('protected readonly passwordRules =');
      expect(out).to.include('minLength: 8');
      expect(out).to.include('digit: true');
      expect(out).to.include('specialCharacter: true');
      expect(out).to.include('lowerCase: true');
      expect(out).to.include('upperCase: true');
      expect(out).to.include('[rules]="passwordRules"');
    });
  });

  it('(AC4) does NOT import HlmInputImports solely for the password field (component encapsulates hlmInput)', () => {
    withFixturesCwd(() => {
      // credential-embed.module.yaml has `name: varchar` too, so HlmInputImports
      // will legitimately appear from that field — assert instead that the
      // partial itself never emits a bare hlmInput directive for password.
      const out = render('partials/fields/password-field.eta', {
        ...buildTemplateData(loadSchema('iam', 'credential-embed')),
        colSpan: 'col-span-12 md:col-span-6',
        propCamel: 'password',
        property: { name: 'password', nullable: false, type: 'password' },
        propLabel: 'iam.credential-embed.Password',
      });

      expect(out).to.not.include('hlmInput');
    });
  });

  it('(AC4) the normal form variant output is unchanged by this fix', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'credential');
      const out = render(TEMPLATE_FORM, buildTemplateData(schema));

      const auroraImports = extractAuroraImports(out);
      expect(auroraImports).to.include('AuroraPasswordInput');
      expect(auroraImports).to.include('HlmPasswordStrength');
      expect(out).to.include('protected readonly passwordRules =');
    });
  });
});
