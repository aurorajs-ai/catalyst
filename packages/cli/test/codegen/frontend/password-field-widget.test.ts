/**
 * TDD guard — `<aurora-password-input>` widget emission for `type: password` fields.
 *
 * The form template must:
 *   (a) emit `<aurora-password-input>` with the canonical bindings inside
 *       `<hlm-field>`, replacing the bare `<input type="password" hlmInput …>`.
 *   (b) emit `<au-hlm-password-strength>` as a grid sibling OUTSIDE `<hlm-field>`.
 *   (c) import `AuroraPasswordInput` from `@aurora` in the TypeScript source.
 *   (d) add `AuroraPasswordInput` to `@Component.imports`.
 *   (e) NOT import `HlmInputImports` solely for the password field (the component
 *       owns its own `hlmInput`).
 *   (f) STILL import `ValidationMessagePipe` — password is a non-boolean field
 *       that uses the external `field-label.eta`. `HlmLabelImports` is dead:
 *       `field-label.eta` emits `hlmFieldLabel`, already exported by the
 *       `HlmFieldImports` this component already imports for `<hlm-field>`.
 *   (g) HlmPasswordStrength imported from `@aurora` when a password field is present.
 *   (h-new) strength meter binds [rules]="passwordRules" (not empty/missing).
 *   (i-new) form component emits a stable `passwordRules` member (OnPush-safe).
 *   (j-new) strength meter binds [password]="signalForm.<prop>().value()" (Signal Forms read).
 *
 * Fixture: `test/codegen/frontend/__fixtures__/blueprint/iam/credential.module.yaml`
 * (a minimal IamCredential schema with `name: varchar` + `password: password`).
 *
 * Run: pnpm exec mocha --forbid-only "test/codegen/frontend/password-field-widget.test.ts"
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

describe('frontend codegen — password-field widget: <aurora-password-input> emission', () => {
  describe('partials/fields/password-field.eta — aurora-password-input markup', () => {
    it('(a) emits <aurora-password-input> with [inputId], [formField], and i18n label bindings', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('<aurora-password-input');
        expect(out).to.include("[inputId]=\"'password'\"");
        expect(out).to.include('[formField]="signalForm.password"');
        expect(out).to.include("[showPasswordLabel]=\"t('ShowPassword')\"");
        expect(out).to.include("[hidePasswordLabel]=\"t('HidePassword')\"");
        expect(out).to.include("[generatePasswordLabel]=\"t('GeneratePassword')\"");
      });
    });

    it('(b) does NOT emit the old bare <input type="password" hlmInput …> for the password field', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The old pattern: bare input with type="password"
        expect(out).to.not.include('type="password"');
      });
    });

    it('(c) emits <au-hlm-password-strength> as a grid sibling with Signal Forms value read', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('<au-hlm-password-strength');
        // FIX 2: value read via Signal Forms field, not model().<prop>
        expect(out).to.include('[password]="signalForm.password().value()"');
        // Must NOT use the old model().<prop> binding
        expect(out).to.not.include('[password]="model().password"');
      });
    });
  });

  describe('__module_name__-form.component.ts.eta — import and component imports', () => {
    it('(d) @aurora import contains AuroraPasswordInput', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.include('AuroraPasswordInput');
      });
    });

    it('(e) @Component.imports contains AuroraPasswordInput', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('AuroraPasswordInput');
      });
    });

    it('(f) @aurora import contains HlmPasswordStrength (strength meter sibling)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.include('HlmPasswordStrength');
      });
    });

    it('(g) @Component.imports contains HlmPasswordStrength', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('HlmPasswordStrength');
      });
    });

    it('(h) does NOT import HlmInputImports solely for the password field (component encapsulates hlmInput)', () => {
      withFixturesCwd(() => {
        // credential.module.yaml has ONLY `name: varchar` + `password: password`.
        // `name` is varchar → still contributes to hasInputField via the
        // ['varchar', 'char', 'int', ...] list, so HlmInputImports will appear
        // from varchar. We need a password-only fixture for this negative gate.
        // Use a schema without varchar: create a minimal schema inline.
        // Actually we verify via the password-only partial template directly.
        // The credential fixture has varchar 'name', so HlmInputImports will come
        // from that. We test via the password-field partial directly instead:
        const out = render('partials/fields/password-field.eta', {
          ...buildTemplateData(loadSchema('iam', 'credential')),
          colSpan: 'col-span-12 md:col-span-6',
          propCamel: 'password',
          property: { name: 'password', nullable: false, type: 'password' },
          propLabel: 'iam.credential.Password',
        });

        // The partial must NOT emit a bare hlmInput directive directly
        expect(out).to.not.include('hlmInput');
      });
    });

    it('(i) does NOT have HlmLabelImports in @Component.imports (field-label.eta now emits hlmFieldLabel, covered by HlmFieldImports)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.not.include('HlmLabelImports');
      });
    });

    it('(j) STILL has ValidationMessagePipe in @Component.imports (password is non-boolean)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('ValidationMessagePipe');
      });
    });
  });

  describe('strength meter review fixes', () => {
    it('(h-new) strength meter binds non-empty [rules]="passwordRules"', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('[rules]="passwordRules"');
        // Ensure it is NOT an inline object literal (would thrash OnPush)
        expect(out).to.not.match(/\[rules\]="\{/);
      });
    });

    it('(i-new) form component emits stable passwordRules member (OnPush-safe, gated on hasPasswordField)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('protected readonly passwordRules =');
        expect(out).to.include('minLength: 8');
        expect(out).to.include('digit: true');
        expect(out).to.include('specialCharacter: true');
        expect(out).to.include('lowerCase: true');
        expect(out).to.include('upperCase: true');
      });
    });

    it('(j-new) [password] reads via Signal Forms field — signalForm.<prop>().value()', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'credential');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('[password]="signalForm.password().value()"');
      });
    });
  });
});
