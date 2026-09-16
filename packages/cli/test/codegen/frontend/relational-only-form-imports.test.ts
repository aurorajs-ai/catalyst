/**
 * Regression guard — a form whose ONLY emitting field is a relational widget
 * (no scalar field at all) must still declare `HlmFieldImports` and
 * `ValidationMessagePipe`.
 *
 * Every field partial under `partials/fields/` (except `boolean-field.eta`)
 * AND every partial under `partials/relationships/` wraps its control in
 * `<hlm-field>` and includes `partials/form/field-errors.eta` (the
 * `| validationMessage` pipe user). Gating those two imports on
 * `renderedFields` — which excludes every relational-widget field by
 * definition — under-counts a relational-only form: the generated component
 * uses both symbols in its template without importing either.
 *
 * Fixture `iam/relation-only-field`: `id` (dropped by the `name !== 'id'`
 * filter), `parentId` (many-to-one, no widget — dropped as a bare FK id; the
 * embed template also treats it as the injected parent FK), `permissionId`
 * (many-to-one, `search-select` widget — the only field either template
 * actually renders).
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

/** Extract the content of `@Component({ ..., imports: [ ... ] })`. */
function extractComponentImports(rendered: string): string {
  const match = rendered.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/);
  expect(match, 'the @Component imports block must be present').to.not.equal(null);
  return match![1];
}

/** Extract the symbol list from `import { ... } from '@aurora'`. */
function extractAuroraImports(rendered: string): string {
  const match = rendered.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
  expect(match, "the '@aurora' import must be present").to.not.equal(null);
  return match![1];
}

describe('frontend codegen — relational-only form still declares HlmFieldImports/ValidationMessagePipe', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('(a) the rendered field is genuinely relational — witness for the assertions below', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'relation-only-field');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('signalForm.permissionId');
        expect(out).to.not.include('signalForm.parentId');
      });
    });

    it('(b) @Component.imports declares HlmFieldImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'relation-only-field');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(extractComponentImports(out)).to.include('HlmFieldImports');
      });
    });

    it('(c) @Component.imports and the @aurora import both declare ValidationMessagePipe', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'relation-only-field');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(extractComponentImports(out)).to.include('ValidationMessagePipe');
        expect(extractAuroraImports(out)).to.include('ValidationMessagePipe');
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta', () => {
    it('(a) the rendered field is genuinely relational — witness for the assertions below', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'relation-only-field');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.include('signalForm.permissionId');
      });
    });

    it('(b) @Component.imports declares HlmFieldImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'relation-only-field');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(extractComponentImports(out)).to.include('HlmFieldImports');
      });
    });

    it('(c) @Component.imports and the @aurora import both declare ValidationMessagePipe', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'relation-only-field');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(extractComponentImports(out)).to.include('ValidationMessagePipe');
        expect(extractAuroraImports(out)).to.include('ValidationMessagePipe');
      });
    });
  });
});
