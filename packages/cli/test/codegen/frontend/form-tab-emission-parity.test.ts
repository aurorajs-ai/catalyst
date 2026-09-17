/**
 * Tab-scoped emission parity between `isFormFieldRenderable`
 * (`src/generator/domain/property-filters.ts`) and TWO decisions in the
 * tabbed form templates that used to bypass it:
 *
 *  - `tabMeta.fieldNames` (both templates) was built from a hand-rolled
 *    filter chain that never checked for a `dispatchField` branch, so a
 *    property with no branch (e.g. a bare `jsonb`) still fed
 *    `<tab>HasErrors()`. The embed template's chain additionally omitted the
 *    `GRID_SELECT_MULTIPLE_ELEMENTS` filter the standalone chain already had,
 *    so a GSME field leaked into ITS `fieldNames` too.
 *  - `emittedFormFields` was computed over ALL visible fields, ignoring the
 *    tab dimension — but `form-body.eta`'s tabbed branch only ever emits
 *    fields grouped per tab. A renderable field with no `widget.tab` opens
 *    an import gate for a control the body never emits. `scalarArrayRelFields`
 *    (search-select-family scalar arrays with no `relationship`) is one such
 *    gate — it OR-ins `hasSearchSelectField` and its three siblings, so it
 *    must be based on the same tab-scoped set, not the wider visible one.
 *
 * Fixture `iam/tab-scoped-emission`: two tabs (`general`, `details`).
 * `name` (general) and `description` (details) genuinely render. `metadata`
 * (jsonb, no widget, tab `details`) has no dispatch branch. `permissions`
 * (grid-select-multiple-elements, tab `general`) is excluded by
 * `isFormFieldRenderable` itself. `isActive` (boolean) and `categoryOptions`
 * (scalar array, `search-select` widget, no relationship) declare no tab at
 * all — the only fields that would justify importing `HlmSwitchImports` and
 * the search-select directive + its `Option[]` input, respectively.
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

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';
const TEMPLATE_FORM_EMBED =
  'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';
const TEMPLATE_DETAIL =
  'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';

const MODULE_KEBAB = 'tab-scoped-emission';

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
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

/** Extract the content of `@Component({ ..., imports: [ ... ] })`. */
function extractComponentImports(rendered: string): string {
  const match = rendered.match(
    /@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/,
  );
  expect(match, 'the @Component imports block must be present').to.not.equal(
    null,
  );
  return match![1];
}

/** Extract the `states` array literal inside `<tabCamel>HasErrors`'s computed. */
function extractTabStates(rendered: string, tabCamel: string): string {
  const re = new RegExp(
    `${tabCamel}HasErrors = computed<boolean>\\(\\(\\) => \\{\\s*const states = \\[([^\\]]*)\\];`,
  );
  const match = rendered.match(re);
  expect(match, `${tabCamel}HasErrors computed must be present`).to.not.equal(
    null,
  );
  return match![1];
}

/** Field names actually fed into a tab's `states` array. */
function fieldNamesFromStates(states: string): string[] {
  return [...states.matchAll(/this\.signalForm\.(\w+)\(\)/g)].map((m) => m[1]);
}

/** Extract the `<au-<mod>-form ... />` tag the detail shell emits. */
function extractFormTag(rendered: string): string {
  const match = rendered.match(
    new RegExp(`<au-${MODULE_KEBAB}-form[\\s\\S]*?/>`),
  );
  expect(
    match,
    `the detail shell must emit an <au-${MODULE_KEBAB}-form /> tag`,
  ).to.not.equal(null);
  return match![0];
}

/** `<rel>Options` inputs the detail shell binds on the form tag. */
function optionsBindingsOf(formTag: string): string[] {
  return [...formTag.matchAll(/\[(\w+Options)\]="/g)].map((m) => m[1]);
}

/** `<rel>Options` inputs the form component declares. */
function optionsInputsOf(rendered: string): string[] {
  return [...rendered.matchAll(/readonly (\w+Options) = input</g)].map(
    (m) => m[1],
  );
}

/** Items of the `@aurora` barrel import, or `[]` when there is no such import. */
function auroraImportItemsOf(rendered: string): string[] {
  // `[^}]*` (not a lazy `[\s\S]*?`) keeps the match inside ONE import
  // statement — a lazy scan would start at the first `import {` in the file
  // and swallow every earlier statement up to the `@aurora` one.
  const match = rendered.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora';/);
  if (!match) return [];
  return match[1]
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function renderFixture(template: string): string {
  return withFixturesCwd(() => {
    const schema = loadSchema('iam', 'tab-scoped-emission');
    return render(template, buildTemplateData(schema));
  });
}

describe('frontend codegen — tab-scoped emission tracks isFormFieldRenderable', () => {
  for (const [templateLabel, template] of [
    ['__module_name__-form.component.ts.eta', TEMPLATE_FORM],
    ['__module_name__-form-embed.component.ts.eta', TEMPLATE_FORM_EMBED],
  ] as const) {
    describe(templateLabel, () => {
      it('the jsonb field with no dispatch branch never enters a tab fieldNames list', () => {
        const out = renderFixture(template);
        const generalNames = fieldNamesFromStates(
          extractTabStates(out, 'general'),
        );
        const detailsNames = fieldNamesFromStates(
          extractTabStates(out, 'details'),
        );

        expect(generalNames).to.not.include('metadata');
        expect(detailsNames).to.not.include('metadata');
      });

      it('the grid-select-multiple-elements field never enters a tab fieldNames list', () => {
        const out = renderFixture(template);
        const generalNames = fieldNamesFromStates(
          extractTabStates(out, 'general'),
        );
        const detailsNames = fieldNamesFromStates(
          extractTabStates(out, 'details'),
        );

        // The m2m control's generated name is the plural-Ids form
        // (`getPropertyName`), not the raw property name — the GSME widget
        // is excluded from the form's control model entirely, so a leaked
        // reference to it is not just a phantom check but a compile error.
        expect(generalNames).to.not.include('permissionIds');
        expect(detailsNames).to.not.include('permissionIds');
      });

      it('every field name in a tab fieldNames list corresponds to a control the body actually renders', () => {
        const out = renderFixture(template);
        const generalNames = fieldNamesFromStates(
          extractTabStates(out, 'general'),
        );
        const detailsNames = fieldNamesFromStates(
          extractTabStates(out, 'details'),
        );

        // Witness: the real, tab-owned controls are genuinely present so this
        // assertion is not vacuously true on an empty tab.
        expect(generalNames).to.include('name');
        expect(detailsNames).to.include('description');

        for (const name of [...generalNames, ...detailsNames]) {
          expect(out).to.include(
            `[formField]="signalForm.${name}"`,
            `"${name}" is listed in a tab's fieldNames but the body renders no control for it`,
          );
        }
      });

      it('a renderable field with no widget.tab opens no import gate the tabbed body never uses', () => {
        const out = renderFixture(template);
        const componentImports = extractComponentImports(out);

        expect(componentImports).to.not.include('HlmSwitchImports');
        expect(out).to.not.match(/@spartan-ng\/helm\/switch/);

        // categoryOptions (scalar array, search-select widget, no relationship,
        // no widget.tab) is the only field in the fixture that would justify
        // either of these — scalarArrayRelFields must honor the same
        // tab-scoped emission set as every other import gate.
        expect(componentImports).to.not.include('SearchSelect');
        expect(out).to.not.include('readonly categoryOptions = input<Option[]>([])');
      });

      it('imports toWireDateTime exactly when the model initializer calls it', () => {
        const out = renderFixture(template);

        // Witness: the model comes from formGroupFields, which carries no tab
        // dimension, so the untabbed `scheduledAt` IS initialized through the
        // normalizer — the assertion below can never pass vacuously.
        expect(out).to.include('toWireDateTime(init?.scheduledAt)');

        const callsNormalizer = /\btoWireDateTime\(/.test(out);
        const importsNormalizer =
          auroraImportItemsOf(out).includes('toWireDateTime');

        expect(
          importsNormalizer,
          'toWireDateTime is called by the class body but not imported from @aurora',
        ).to.equal(callsNormalizer);
      });
    });
  }

  describe('__module_name__-detail.component.ts.eta', () => {
    it('binds no <rel>Options input the form component does not declare', () => {
      const detail = renderFixture(TEMPLATE_DETAIL);
      const form = renderFixture(TEMPLATE_FORM);

      const bindings = optionsBindingsOf(extractFormTag(detail));
      const declared = new Set(optionsInputsOf(form));

      // Witness: `managerId` is a tab-owned relational field, so the shell
      // genuinely forwards one options input here.
      expect(bindings).to.include('managerOptions');

      for (const binding of bindings) {
        expect(
          declared.has(binding),
          `the shell binds [${binding}] but the form declares no "${binding}" input (NG8002)`,
        ).to.equal(true);
      }
    });
  });
});
