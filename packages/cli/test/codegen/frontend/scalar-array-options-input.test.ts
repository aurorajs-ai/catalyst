/**
 * Regression guard — scalar-array fields with a relational widget (no
 * `relationship`) must declare `readonly <propCamel> = input<Option[]>([])`
 * in the form component and null-filter their `init` projection.
 *
 * Real-world case: `o-auth/client.scopeOptions` — an `array` property with
 * `multiple-search-select` widget and NO `relationship`. Before this fix the
 * form component silently omitted the `Options` input declaration because the
 * scalar-array field was neither a relational field (no `relationship`) nor a
 * regular rendered field (relational widget excluded it from `renderedFields`).
 *
 * Fixtures:
 *   - `o-auth/scope` — has `scopeOptions: array` + `multiple-search-select`
 *     widget, no `relationship`. Used for the main form template test.
 *   - `o-auth/scope-client` — adds a `many-to-one` FK so the embed template's
 *     SPEC-15 guard passes (embed requires a parent FK). Also carries the same
 *     `scopeOptions` scalar-array field.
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

describe('frontend codegen — scalar-array property with relational widget (no relationship)', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('(a) emits readonly <propCamel> = input<Option[]>([])', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('readonly scopeOptions = input<Option[]>([])');
      });
    });

    it('(b) imports Option from @aurora', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The @aurora import block must contain 'Option'
        const auroraImportMatch = out.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
        expect(auroraImportMatch, '@aurora import must be present').to.not.equal(null);
        const importedNames = auroraImportMatch![1];
        expect(importedNames).to.include('Option');
      });
    });

    it('(b2) @aurora import includes the directive for the scalar-array widget (MultipleSearchSelect)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const auroraImportMatch = out.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
        expect(auroraImportMatch, '@aurora import must be present').to.not.equal(null);
        const importedNames = auroraImportMatch![1];
        expect(importedNames).to.include('MultipleSearchSelect');
      });
    });

    it('(b3) @Component.imports includes the directive for the scalar-array widget (MultipleSearchSelect)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The @Component({ imports: [...] }) block must contain MultipleSearchSelect
        const componentImportsMatch = out.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/);
        expect(componentImportsMatch, '@Component imports block must be present').to.not.equal(null);
        const componentImportsBlock = componentImportsMatch![1];
        expect(componentImportsBlock).to.include('MultipleSearchSelect');
      });
    });

    it('(c) init projection uses null-safe source + flatMap null-filter for scopeOptions', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The linkedSignal computation must null-safe the source itself (init?.)
        // because linkedSignal has no early-return guard when initial() is null.
        expect(out).to.include(
          '(init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))',
        );
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta', () => {
    it('(a) emits readonly <propCamel> = input<Option[]>([])', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope-client');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.include('readonly scopeOptions = input<Option[]>([])');
      });
    });

    it('(b) imports Option from @aurora', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope-client');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const auroraImportMatch = out.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
        expect(auroraImportMatch, '@aurora import must be present').to.not.equal(null);
        const importedNames = auroraImportMatch![1];
        expect(importedNames).to.include('Option');
      });
    });

    it('(b2) @aurora import includes the directive for the scalar-array widget (MultipleSearchSelect)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope-client');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const auroraImportMatch = out.match(/import\s*\{([^}]*)\}\s*from\s*'@aurora'/);
        expect(auroraImportMatch, '@aurora import must be present').to.not.equal(null);
        const importedNames = auroraImportMatch![1];
        expect(importedNames).to.include('MultipleSearchSelect');
      });
    });

    it('(b3) @Component.imports includes the directive for the scalar-array widget (MultipleSearchSelect)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope-client');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        const componentImportsMatch = out.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/);
        expect(componentImportsMatch, '@Component imports block must be present').to.not.equal(null);
        const componentImportsBlock = componentImportsMatch![1];
        expect(componentImportsBlock).to.include('MultipleSearchSelect');
      });
    });

    it('(c) init projection uses null-safe source + flatMap null-filter for scopeOptions', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'scope-client');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        // The linkedSignal computation must null-safe the source itself (init?.)
        // because linkedSignal has no early-return guard when initial() is null.
        expect(out).to.include(
          '(init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))',
        );
      });
    });
  });
});
