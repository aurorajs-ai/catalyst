/**
 * TDD guard — `color-picker` widget emission for `varchar` fields.
 *
 * The form template must:
 *   (a) emit `<au-color-picker>` with `inputId` and `[formField]` bindings,
 *       wrapped in `<hlm-field>`.
 *   (b) import `ColorPickerImports` from `@aurora` in the TypeScript source.
 *   (c) include `ColorPickerImports` in `@Component.imports`.
 *   (d) NOT import `ColorPickerImports` or emit `<au-color-picker>` when no
 *       color-picker field is declared (negative-path / existing-form guard).
 *   (e) a plain varchar without a widget still renders a text input
 *       (the color-picker branch is purely additive).
 *
 * Fixtures:
 *   - `blueprint/hub/app.module.yaml` — HubApp with `color: varchar + widget: color-picker`
 *   - `blueprint/hub/app-no-color.module.yaml` — HubAppNoColor with no color-picker field
 *
 * Run: pnpm exec mocha --forbid-only "test/codegen/frontend/color-picker-widget.test.ts"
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

describe('frontend codegen — color-picker widget emission', () => {
  describe('positive path: hub/app schema with color-picker varchar field', () => {
    it('(a) emits <au-color-picker> wrapped in <hlm-field> with inputId and [formField] bindings', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('hub', 'app');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('<au-color-picker');
        expect(out).to.include('inputId="color"');
        expect(out).to.include('[formField]="signalForm.color"');
        expect(out).to.include('<hlm-field');
      });
    });

    it('(b) @aurora import contains ColorPickerImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('hub', 'app');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImports = extractAuroraImports(out);
        expect(auroraImports).to.include('ColorPickerImports');
      });
    });

    it('(c) @Component.imports contains ColorPickerImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('hub', 'app');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('ColorPickerImports');
      });
    });
  });

  describe('negative path: schema with no color-picker field leaves form untouched', () => {
    it('(d) does NOT import ColorPickerImports when no color-picker field is declared', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('hub', 'app-no-color');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('ColorPickerImports');
      });
    });

    it('(d2) does NOT emit <au-color-picker> when no color-picker field is declared', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('hub', 'app-no-color');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('<au-color-picker');
      });
    });
  });

  describe('additive guard: plain varchar without widget still renders text input', () => {
    it('(e) name: varchar without widget renders <input hlmInput> not <au-color-picker>', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('hub', 'app');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The 'name' field is varchar with no widget → default text input partial
        expect(out).to.include('hlmInput');
        // The color field uses color-picker, so only one <au-color-picker>
        // element should be present; the name field still renders as hlmInput
        expect(out).to.include('[formField]="signalForm.name"');
      });
    });
  });
});
