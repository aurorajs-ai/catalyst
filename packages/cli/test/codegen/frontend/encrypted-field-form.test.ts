/**
 * TDD guard — an `encrypted` property renders a WRITE-ONLY masked input
 * (`<aurora-password-input [showGenerate]="false">`, no
 * `<au-hlm-password-strength>`), with omit-on-empty semantics in edit mode
 * and a conditional `required` that only applies in create mode.
 *
 * Covers BOTH the standalone form (`__module_name__-form.component.ts.eta`)
 * and the `-form-embed` dialog variant.
 *
 * Regression (spec scenario "the password form is unchanged"):
 * a `password`-only fixture (the pre-existing `iam/credential` /
 * `iam/credential-embed` fixtures) must render BYTE-IDENTICAL output to the
 * pre-change template — captured in
 * `__fixtures__/snapshots/credential-form-baseline.txt` and
 * `__fixtures__/snapshots/credential-embed-form-baseline.txt` BEFORE any
 * template edit (rendered with the unchanged 2.x/3.x code, so the
 * comparison is against the real prior output, not against new code).
 *
 * Fixtures:
 *   - `iam/encrypted-form-widget` — `name: varchar` + `apiToken: encrypted,
 *     nullable: false` (standalone form).
 *   - `iam/encrypted-form-embed-widget` — same + a many-to-one FK
 *     (`permissionId`), required for the form-embed template to render.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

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
const SNAPSHOTS_DIR = join(FIXTURES_DIR, 'snapshots');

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

/**
 * Runs the emitted omission guard against a payload, as the browser would:
 * the guard condition is evaluated in a sandbox whose `ctx` exposes only the
 * mode accessors the generated code reads through `this`.
 */
function runOmission(
  rendered: string,
  field: string,
  mode: 'edit' | 'new',
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const guards = [
    ...rendered.matchAll(
      new RegExp(`if \\(([^\\n]*payload\\['${field}'\\])\\) \\{\\s*delete payload\\['${field}'\\];\\s*\\}`, 'g'),
    ),
  ];
  expect(guards, `omission guard for ${field}`).to.have.lengthOf(1);
  const condition = guards[0][1].replaceAll('this.', 'ctx.');
  const ctx = { mode: () => mode, transportMode: () => null };
  if (runInNewContext(condition, { ctx, payload })) {
    delete payload[field];
  }

  return payload;
}

describe('encrypted property — form widget', () => {
  describe('standalone form — partials/fields/encrypted-field.eta dispatch', () => {
    const schema = withFixturesCwd(() => loadSchema('iam', 'encrypted-form-widget'));
    const out = withFixturesCwd(() => render(TEMPLATE_FORM, buildTemplateData(schema)));

    it('emits <aurora-password-input> bound to apiToken with [showGenerate]="false"', () => {
      expect(out).to.include('<aurora-password-input');
      expect(out).to.include('[formField]="signalForm.apiToken"');
      expect(out).to.include('[showGenerate]="false"');
    });

    it('does NOT emit <au-hlm-password-strength> (no password field present)', () => {
      expect(out).to.not.include('<au-hlm-password-strength');
    });

    it('imports AuroraPasswordInput from @aurora (write-only masked control)', () => {
      const auroraImports = extractAuroraImports(out);
      expect(auroraImports).to.include('AuroraPasswordInput');
    });

    it('does NOT import HlmPasswordStrength (gated on password only, not encrypted)', () => {
      const auroraImports = extractAuroraImports(out);
      expect(auroraImports).to.not.include('HlmPasswordStrength');
    });

    it('does NOT declare passwordRules (no password field present)', () => {
      expect(out).to.not.include('passwordRules');
    });

    it('@Component.imports contains AuroraPasswordInput but not HlmPasswordStrength', () => {
      const componentImports = extractComponentImports(out);
      expect(componentImports).to.include('AuroraPasswordInput');
      expect(componentImports).to.not.include('HlmPasswordStrength');
    });

    it('a non-nullable encrypted field emits a conditional required (create mode only), not the bare required', () => {
      expect(out).to.include(
        "required(path.apiToken, { when: () => (this.transportMode() ?? this.mode()) !== 'edit' });",
      );
      expect(out).to.not.match(/\brequired\(path\.apiToken\);/);
    });

    it('submit() omits the apiToken key in edit mode when empty, keeps it otherwise (bracket access, no TS4111)', () => {
      expect(out).to.include('const payload: Record<string, unknown> = { ...this.model() };');
      expect(out).to.match(
        /if \(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' && !payload\['apiToken'\]\) \{\s*delete payload\['apiToken'\];\s*\}/,
      );
      expect(out).to.not.match(/!payload\.apiToken\b/);
      expect(out).to.not.match(/delete payload\.apiToken\b/);
      expect(out).to.include('this.save.emit(payload as unknown as IamEncryptedFormWidget);');
    });

    it("initializes apiToken to '' from the model, in both create and edit mode (read documents never carry it)", () => {
      expect(out).to.include("apiToken: init?.apiToken ?? '',");
    });

    it("the apiToken label asterisk is mode-gated (create only), unlike a plain required field", () => {
      expect(out).to.match(
        /@if \(\(transportMode\(\) \?\? mode\(\)\) !== 'edit'\) \{<span aria-hidden="true" class="text-muted-foreground\/70 align-top text-xs">\*<\/span>\}/,
      );
    });

    it("a non-nullable, non-encrypted field's (name) required asterisk stays unconditional", () => {
      expect(out).to.match(
        /\{\{ t\('iam\.encrypted-form-widget\.Name'\) \}\}<span aria-hidden="true" class="text-muted-foreground\/70 align-top text-xs">\*<\/span>/,
      );
      expect(out).to.not.match(/\{\{ t\('iam\.encrypted-form-widget\.Name'\) \}\}@if/);
    });
  });

  describe('form-embed variant — same widget + omit-on-empty semantics', () => {
    const schema = withFixturesCwd(() => loadSchema('iam', 'encrypted-form-embed-widget'));
    const out = withFixturesCwd(() => render(TEMPLATE_FORM_EMBED, buildTemplateData(schema)));

    it('emits <aurora-password-input> bound to apiToken with [showGenerate]="false"', () => {
      expect(out).to.include('<aurora-password-input');
      expect(out).to.include('[formField]="signalForm.apiToken"');
      expect(out).to.include('[showGenerate]="false"');
    });

    it('does NOT emit <au-hlm-password-strength>', () => {
      expect(out).to.not.include('<au-hlm-password-strength');
    });

    it('imports AuroraPasswordInput but not HlmPasswordStrength', () => {
      const auroraImports = extractAuroraImports(out);
      expect(auroraImports).to.include('AuroraPasswordInput');
      expect(auroraImports).to.not.include('HlmPasswordStrength');
    });

    it('a non-nullable encrypted field emits a conditional required', () => {
      expect(out).to.include(
        "required(path.apiToken, { when: () => (this.transportMode() ?? this.mode()) !== 'edit' });",
      );
    });

    it('submit() omits the apiToken key in edit mode when empty (composes with the FK injection, bracket access, no TS4111)', () => {
      expect(out).to.include(
        'const payload: Record<string, unknown> = { ...this.model(), permissionId: this.parentValue() };',
      );
      expect(out).to.match(
        /if \(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' && !payload\['apiToken'\]\) \{\s*delete payload\['apiToken'\];\s*\}/,
      );
      expect(out).to.not.match(/!payload\.apiToken\b/);
      expect(out).to.not.match(/delete payload\.apiToken\b/);
      expect(out).to.include('this.save.emit(payload as unknown as IamEncryptedFormEmbedWidget);');
    });

    it("initializes apiToken to '' from the model, in both create and edit mode (read documents never carry it)", () => {
      expect(out).to.include("apiToken: init?.apiToken ?? '',");
    });

    it("the apiToken label asterisk is mode-gated (create only), unlike a plain required field", () => {
      expect(out).to.match(
        /@if \(\(transportMode\(\) \?\? mode\(\)\) !== 'edit'\) \{<span aria-hidden="true" class="text-muted-foreground\/70 align-top text-xs">\*<\/span>\}/,
      );
    });

    it("a non-nullable, non-encrypted field's (name) required asterisk stays unconditional", () => {
      expect(out).to.match(
        /\{\{ t\('iam\.encrypted-form-embed-widget\.Name'\) \}\}<span aria-hidden="true" class="text-muted-foreground\/70 align-top text-xs">\*<\/span>/,
      );
      expect(out).to.not.match(/\{\{ t\('iam\.encrypted-form-embed-widget\.Name'\) \}\}@if/);
    });
  });

  describe('password property — empty value is omitted from the payload in BOTH modes', () => {
    for (const [label, template, name] of [
      ['standalone form', TEMPLATE_FORM, 'credential'],
      ['form-embed', TEMPLATE_FORM_EMBED, 'credential-embed'],
    ] as const) {
      describe(label, () => {
        const schema = withFixturesCwd(() => loadSchema('iam', name));
        const out = withFixturesCwd(() => render(template, buildTemplateData(schema)));

        it('deletes an empty password in new mode', () => {
          const result = runOmission(out, 'password', 'new', { name: 'a', password: '' });
          expect(result).to.not.have.property('password');
        });

        it('deletes an empty password in edit mode', () => {
          const result = runOmission(out, 'password', 'edit', { name: 'a', password: '' });
          expect(result).to.not.have.property('password');
        });

        it('keeps a non-empty password in both modes', () => {
          for (const mode of ['new', 'edit'] as const) {
            const result = runOmission(out, 'password', mode, { name: 'a', password: 'S3cret!pass' });
            expect(result).to.have.property('password', 'S3cret!pass');
          }
        });
      });
    }

    describe('encrypted rule is unchanged (edit-only)', () => {
      const schema = withFixturesCwd(() => loadSchema('iam', 'encrypted-form-widget'));
      const out = withFixturesCwd(() => render(TEMPLATE_FORM, buildTemplateData(schema)));

      it('keeps an empty encrypted value in new mode', () => {
        const result = runOmission(out, 'apiToken', 'new', { apiToken: '', name: 'a' });
        expect(result).to.have.property('apiToken', '');
      });

      it('deletes an empty encrypted value in edit mode', () => {
        const result = runOmission(out, 'apiToken', 'edit', { apiToken: '', name: 'a' });
        expect(result).to.not.have.property('apiToken');
      });

      it('keeps a non-empty encrypted value in edit mode', () => {
        const result = runOmission(out, 'apiToken', 'edit', { apiToken: 'tok', name: 'a' });
        expect(result).to.have.property('apiToken', 'tok');
      });
    });
  });

  describe('regression — a password-only fixture renders identically to the captured baseline', () => {
    it('standalone form: iam/credential renders identically to the captured baseline', () => {
      const schema = withFixturesCwd(() => loadSchema('iam', 'credential'));
      const out = withFixturesCwd(() => render(TEMPLATE_FORM, buildTemplateData(schema)));
      const baseline = readFileSync(join(SNAPSHOTS_DIR, 'credential-form-baseline.txt'), 'utf8');

      expect(out).to.equal(baseline);
    });

    it('form-embed: iam/credential-embed renders identically to the captured baseline', () => {
      const schema = withFixturesCwd(() => loadSchema('iam', 'credential-embed'));
      const out = withFixturesCwd(() => render(TEMPLATE_FORM_EMBED, buildTemplateData(schema)));
      const baseline = readFileSync(join(SNAPSHOTS_DIR, 'credential-embed-form-baseline.txt'), 'utf8');

      expect(out).to.equal(baseline);
    });
  });
});
