/**
 * TDD guard — `dialog-string-list` / `inline-string-list` widget emission for `varchar[]` fields.
 *
 * Both the standalone form (`*-form.component.ts`) and the embedded dialog form
 * (`*-form-embed.component.ts`, the only form a `front.detailMode: dialog` module renders) must:
 *   (a) emit `<au-string-list>` inside `<hlm-field>` with the right `mode`, `inputId`,
 *       `[formField]`, `[label]` and a `[translations]` literal built from `StringList.*` keys.
 *   (b) import `StringListImports` from `@aurora` and list it in `@Component.imports` ONLY when
 *       such a field is rendered.
 *   (c) emit nothing for a bare `varchar[]` (no widget), exactly as before.
 *   (d) render a file that PARSES (the partial lands inside the host `template: \`...\`` literal,
 *       eta Rule 4c) with no blank-line noise inside the element.
 *   (e) only reference `StringList.*` keys the scaffold ships in `public/i18n/{en,es}.json`.
 *
 *   (f) always pass a `[validator]` with the EFFECTIVE element length: `arrayOptions.maxLength` or
 *       the varchar default the column falls back to.
 *
 * Fixtures: `blueprint/iam/string-list-{view,dialog,bare,limited}.module.yaml`.
 *
 * Run: pnpm exec mocha --forbid-only "test/codegen/frontend/string-list-widget.test.ts"
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  DEFAULT_TYPE_LENGTH,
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
const MIRROR_I18N_DIR = join(
  TEST_DIR,
  '../../../src/templates/frontend/application/public/i18n',
);

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';
const TEMPLATE_FORM_EMBED =
  'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';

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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function renderFixture(template: string, bc: string, module: string): string {
  return withFixturesCwd(() => render(template, buildTemplateData(loadSchema(bc, module))));
}

/** Extract the symbol list from `import { ... } from '@aurora'`. */
function extractAuroraImports(rendered: string): string {
  const match = rendered.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
  expect(match, '@aurora import must be present in the rendered output').to.not.equal(null);

  return match![1];
}

/** Extract the content of `@Component({ ..., imports: [ ... ] })`. */
function extractComponentImports(rendered: string): string {
  const match = rendered.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/);
  expect(match, '@Component imports block must be present in the rendered output').to.not.equal(
    null,
  );

  return match![1];
}

/** Every `<au-string-list ... />` element of the render. */
function extractElements(rendered: string): string[] {
  return rendered.match(/<au-string-list[\s\S]*?\n\s*\/>/g) ?? [];
}

function getSyntaxErrors(source: string): ts.Diagnostic[] {
  const { diagnostics } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: 'form.component.ts',
    reportDiagnostics: true,
  });

  return diagnostics ?? [];
}

function stringListKeys(rendered: string): string[] {
  return [...new Set([...rendered.matchAll(/'StringList\.([A-Za-z]+)'/g)].map((m) => m[1]))];
}

describe('frontend codegen — string-list widgets', () => {
  describe('standalone form (view mode)', () => {
    let out: string;

    before(() => {
      out = renderFixture(TEMPLATE_FORM, 'iam', 'string-list-view');
    });

    it('(a) emits one <au-string-list> per widget, wrapped in <hlm-field>', () => {
      const elements = extractElements(out);

      expect(elements).to.have.lengthOf(2);
      expect(out).to.include('<hlm-field');
    });

    it('(a) dialog-string-list renders mode="dialog" with its bindings', () => {
      const element = extractElements(out).find((e) => e.includes('inputId="redirectUris"'))!;

      expect(element).to.include('mode="dialog"');
      expect(element).to.include('[formField]="signalForm.redirectUris"');
      expect(element).to.include("[label]=\"t('iam.string-list-view.RedirectUris')\"");
      expect(element).to.include('[translations]');
      expect(element).to.include("t('StringList.");
    });

    it('(a) inline-string-list renders mode="inline" and the same bindings', () => {
      const element = extractElements(out).find((e) => e.includes('inputId="allowedScopes"'))!;

      expect(element).to.include('mode="inline"');
      expect(element).to.include('[formField]="signalForm.allowedScopes"');
      expect(element).to.include("[label]=\"t('iam.string-list-view.AllowedScopes')\"");
    });

    it('(a) count texts choose a One or Other key and two-argument texts pass both values', () => {
      const element = extractElements(out)[0];

      expect(element).to.match(
        /itemsInList: \(n\) => n === 1 \? t\('StringList\.ItemsInListOne', \{ n: n \}\) : t\('StringList\.ItemsInListOther', \{ n: n \}\)/,
      );
      expect(element).to.include("moved: (position, total) => t('StringList.Moved'");
    });

    it('(a) wires the clear-search and reordered texts', () => {
      for (const element of extractElements(out)) {
        expect(element).to.include("clearSearch: t('StringList.ClearSearch')");
        expect(element).to.include("reordered: t('StringList.Reordered')");
      }
    });

    it('(b) imports StringListImports from @aurora and lists it in @Component.imports', () => {
      expect(extractAuroraImports(out)).to.include('StringListImports');
      expect(extractComponentImports(out)).to.include('StringListImports');
    });

    it('(d) the render parses and the element has no blank lines nor host-literal breakers', () => {
      const errors = getSyntaxErrors(out);

      expect(
        errors,
        errors.map((e) => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('\n'),
      ).to.have.lengthOf(0);

      expect(out, 'no blank line between consecutive fields').to.not.match(
        /<\/hlm-field>\n[ \t]*\n[ \t]*<hlm-field/,
      );

      for (const element of extractElements(out)) {
        expect(element, 'no blank line inside the element').to.not.match(/\n\s*\n/);
        expect(element).to.not.include('`');
        expect(element).to.not.include('${');
      }
    });
  });

  describe('embedded form (dialog mode)', () => {
    let out: string;

    before(() => {
      out = renderFixture(TEMPLATE_FORM_EMBED, 'iam', 'string-list-dialog');
    });

    it('(a) renders the field in the embedded form', () => {
      const element = extractElements(out)[0];

      expect(element).to.include('mode="dialog"');
      expect(element).to.include('inputId="redirectUris"');
      expect(element).to.include('[formField]="signalForm.redirectUris"');
    });

    it('(b) imports StringListImports in the embedded form too', () => {
      expect(extractAuroraImports(out)).to.include('StringListImports');
      expect(extractComponentImports(out)).to.include('StringListImports');
    });

    it('(d) the render parses', () => {
      expect(getSyntaxErrors(out)).to.have.lengthOf(0);
    });
  });

  describe('negative path', () => {
    it('(b) a form without a string-list field imports neither the control nor the element', () => {
      // The embedded form needs a many-to-one parent FK, so it gets its own fixture.
      const renders = [
        renderFixture(TEMPLATE_FORM, 'hub', 'app-no-color'),
        renderFixture(TEMPLATE_FORM_EMBED, 'iam', 'credential-embed'),
      ];

      for (const out of renders) {
        expect(out).to.not.include('StringListImports');
        expect(out).to.not.include('<au-string-list');
      }
    });

    it('(c) a bare varchar[] without a widget emits nothing', () => {
      const out = renderFixture(TEMPLATE_FORM, 'iam', 'string-list-bare');

      expect(out).to.not.include('<au-string-list');
      expect(out).to.not.include('signalForm.tags');
      expect(out).to.not.include('StringListImports');
    });
  });

  describe('entry length validator', () => {
    let out: string;

    before(() => {
      out = renderFixture(TEMPLATE_FORM, 'iam', 'string-list-limited');
    });

    it('(f) arrayOptions.maxLength emits a validator with that number and the message key', () => {
      const element = extractElements(out).find((e) => e.includes('inputId="redirectUris"'))!;

      expect(element).to.include(
        "[validator]=\"(value) => value.length > 64 ? t('StringList.EntryTooLong', { max: 64 }) : null\"",
      );
    });

    it('(f) a property without arrayOptions.maxLength validates against the varchar default', () => {
      const element = extractElements(out).find((e) => e.includes('inputId="allowedScopes"'))!;
      const max = DEFAULT_TYPE_LENGTH.varchar;

      expect(max).to.be.a('number');
      expect(element).to.include(
        `[validator]="(value) => value.length > ${max} ? t('StringList.EntryTooLong', { max: ${max} }) : null"`,
      );
    });

    it('(f) the render parses and EntryTooLong exists in the scaffold dictionaries', () => {
      expect(getSyntaxErrors(out)).to.have.lengthOf(0);

      for (const lang of ['en', 'es']) {
        const dictionary = JSON.parse(readFileSync(join(MIRROR_I18N_DIR, `${lang}.json`), 'utf8')) as {
          StringList?: Record<string, string>;
        };

        expect(dictionary.StringList, `${lang}.json`).to.have.property('EntryTooLong');
      }
    });
  });

  describe('i18n keys', () => {
    it('(e) every StringList.* key of the render exists in the scaffold en.json and es.json', () => {
      const keys = stringListKeys(renderFixture(TEMPLATE_FORM, 'iam', 'string-list-view'));

      expect(keys.length).to.be.greaterThan(0);

      for (const lang of ['en', 'es']) {
        const dictionary = JSON.parse(readFileSync(join(MIRROR_I18N_DIR, `${lang}.json`), 'utf8')) as {
          StringList?: Record<string, string>;
        };

        for (const key of keys) {
          expect(dictionary.StringList, `${lang}.json StringList group`).to.have.property(key);
        }
      }
    });
  });
});
