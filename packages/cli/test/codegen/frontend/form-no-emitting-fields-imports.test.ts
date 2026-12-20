/**
 * Regression guard — a form whose ONLY form-detail-eligible property is a
 * one-to-many relationship with no widget must declare NO unused imports.
 *
 * `getFormDetailFieldsProperties` does not exclude one-to-many relationships
 * (only `getFormGroupFieldsProperties`'s sibling filters do via
 * `isAllowProperty`'s `allowOneToManyRelationShip` default), so such a
 * property survives into `formFields`. `form-body.eta`'s own
 * `isRenderableField` then drops it (its `isAllowProperty` call carries no
 * override, so the one-to-many default of `false` applies) — the `<form>`
 * renders empty. But the component templates computed `renderedFields` /
 * `relationalFields` with a narrower, hand-rolled filter that never called
 * `isAllowProperty` at all, so the property was still counted as "rendered"
 * there — the import gates (`hasAnyRenderedField`, `hasNonBooleanField`) came
 * out `true` for a form with zero actual controls, and `FormField` was
 * imported unconditionally regardless.
 *
 * Fixture `production-planning/only-navigation`: `id` (dropped by the `name
 * !== 'id'` filter), `equipmentId` (many-to-one FK, dropped — `id` type with
 * no widget), `children` (one-to-many, no widget — the phantom field). Real
 * emission for both templates is therefore empty.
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

/** Extract the content of `@Component({ ..., imports: [ ... ] })`. */
function extractComponentImports(rendered: string): string {
  const match = rendered.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/);
  expect(match, 'the @Component imports block must be present').to.not.equal(null);
  return match![1];
}

/** Extract the symbol list from `import { ... } from '@angular/forms/signals'`. */
function extractSignalsImport(rendered: string): string {
  const match = rendered.match(/import\s*\{([^}]*)\}\s*from\s*'@angular\/forms\/signals'/);
  expect(match, "the '@angular/forms/signals' import must be present").to.not.equal(null);
  return match![1];
}

describe('frontend codegen — form with zero emitting fields imports nothing unused', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('(a) the <form> renders no field binding — the fixture truly has zero emitting fields', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'only-navigation');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.match(/formField\]="signalForm\./);
      });
    });

    it('(b) @Component.imports declares neither FormField, ValidationMessagePipe nor HlmFieldImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'only-navigation');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.not.include('FormField');
        expect(componentImports).to.not.include('ValidationMessagePipe');
        expect(componentImports).to.not.include('HlmFieldImports');
        // Witness: TranslocoDirective is genuinely used (`*transloco`), so the
        // imports block is not vacuously empty.
        expect(componentImports).to.include('TranslocoDirective');
      });
    });

    it('(c) the @angular/forms/signals import keeps form/submit but drops FormField', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'only-navigation');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const signalsImport = extractSignalsImport(out);
        expect(signalsImport).to.include('form');
        expect(signalsImport).to.include('submit');
        expect(signalsImport).to.not.match(/\bFormField\b/);
      });
    });

    it('(d) regression — a form WITH real fields keeps declaring FormField, ValidationMessagePipe and HlmFieldImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('FormField');
        expect(componentImports).to.include('ValidationMessagePipe');
        expect(componentImports).to.include('HlmFieldImports');

        const signalsImport = extractSignalsImport(out);
        expect(signalsImport).to.match(/\bFormField\b/);
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta', () => {
    it('(a) the <form> renders no field binding — the fixture truly has zero emitting fields', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'only-navigation');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.not.match(/formField\]="signalForm\./);
      });
    });

    it('(b) @Component.imports declares neither FormField, ValidationMessagePipe nor HlmFieldImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'only-navigation');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.not.include('FormField');
        expect(componentImports).to.not.include('ValidationMessagePipe');
        expect(componentImports).to.not.include('HlmFieldImports');
        expect(componentImports).to.include('TranslocoDirective');
      });
    });

    it('(c) the @angular/forms/signals import keeps form/submit but drops FormField', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'only-navigation');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const signalsImport = extractSignalsImport(out);
        expect(signalsImport).to.include('form');
        expect(signalsImport).to.include('submit');
        expect(signalsImport).to.not.match(/\bFormField\b/);
      });
    });

    it('(d) regression — an embed WITH real fields keeps declaring FormField, ValidationMessagePipe and HlmFieldImports', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const componentImports = extractComponentImports(out);
        expect(componentImports).to.include('FormField');
        expect(componentImports).to.include('ValidationMessagePipe');
        expect(componentImports).to.include('HlmFieldImports');

        const signalsImport = extractSignalsImport(out);
        expect(signalsImport).to.match(/\bFormField\b/);
      });
    });
  });
});
