/**
 * Frontend codegen — `select` / `multiple-select` widgets (both the
 * `-form.component.ts.eta` and `-form-embed.component.ts.eta` variants)
 * honor the target aggregate's `front.displayField` template instead of
 * hardcoding `option.name`.
 *
 * The option list is a static Angular interpolation of the resolved
 * template (no per-option lookup); the trigger's `itemToString` (built via
 * `itemLabelOf`) is declared with the SAME resolved template — both render
 * identical text for the same target. Verified against the
 * `iam/tab-scoped-emission` fixture (managerId -> iam/permission,
 * displayField `'{code} - {name}'`), the `iam/multiple-select-template`
 * fixture (permissions -> iam/permission, same template), and the
 * `iam/embed-select-template` fixture (reviewerId -> iam/permission, same
 * template, embed-eligible).
 *
 * A target with the DEFAULT displayField (`{name}`) renders `{{ option.name }}`
 * in the list and `itemLabelOf(this.xOptions)` with no second argument, so a
 * module whose target declares no displayField does not drift on its next regen.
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

describe('frontend codegen — select/multiple-select honor front.displayField', () => {
  describe('select — template-shape target (iam/tab-scoped-emission -> iam/permission)', () => {
    it('renders the option list as a direct interpolation of the resolved template, no per-option lookup', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tab-scoped-emission');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          '<hlm-select-item [value]="option.id">{{ option.code }} - {{ option.name }}</hlm-select-item>',
        );
        expect(out).to.not.include('ItemToString(option.id)');
      });
    });

    it('emits itemLabelOf with the resolved template', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tab-scoped-emission');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          "protected readonly managerItemToString = itemLabelOf(this.managerOptions, '{code} - {name}');",
        );
      });
    });

    it('the option list and the itemToString trigger derive from the same declared template', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tab-scoped-emission');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('{{ option.code }} - {{ option.name }}');
        expect(out).to.include(
          "itemLabelOf(this.managerOptions, '{code} - {name}')",
        );
      });
    });
  });

  describe('select — default target (iam/tag) stays on the plain option.name shape', () => {
    it('renders {{ option.name }} in the option list, no itemToString lookup', () => {
      withFixturesCwd(() => {
        const property = {
          name: 'tagId',
          nullable: true,
          relationship: {
            aggregateName: 'IamTag',
            avoidConstraint: true,
            field: 'tag',
            modulePath: 'iam/tag',
            type: 'many-to-one',
          },
          type: 'id',
          widget: { type: WidgetType.SELECT },
        };

        const out = render('partials/relationships/select.eta', {
          colSpan: 'col-span-12',
          propCamel: 'tagId',
          property,
          propLabel: 'iam.demo.TagId',
        });

        expect(out).to.include(
          '<hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>',
        );
        expect(out).to.not.include('ItemToString(option.id)');
      });
    });
  });

  describe('multiple-select — template-shape target (iam/multiple-select-template -> iam/permission)', () => {
    it('renders the option list as a direct interpolation and emits itemLabelOf with the template', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'multiple-select-template');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          '<hlm-select-item [value]="option.id">{{ option.code }} - {{ option.name }}</hlm-select-item>',
        );
        expect(out).to.include(
          "protected readonly permissionItemToString = itemLabelOf(this.permissionOptions, '{code} - {name}');",
        );
        // The trigger summary stays a single lookup for the first selected value.
        expect(out).to.include('permissionItemToString(values[0])');
      });
    });
  });

  describe('multiple-select — default target (iam/dialog-m2m tags -> iam/tag) stays on the plain option.name shape', () => {
    it('renders {{ option.name }} in the option list and itemLabelOf with no template argument', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          '<hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>',
        );
        expect(out).to.include(
          'protected readonly tagItemToString = itemLabelOf(this.tagOptions);',
        );
      });
    });
  });

  describe('form-embed — select honors front.displayField (iam/embed-select-template -> iam/permission)', () => {
    it('renders the option list as a direct interpolation and emits itemLabelOf with the template', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'embed-select-template');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.include(
          '<hlm-select-item [value]="option.id">{{ option.code }} - {{ option.name }}</hlm-select-item>',
        );
        expect(out).to.include(
          "protected readonly reviewerItemToString = itemLabelOf(this.reviewerOptions, '{code} - {name}');",
        );
      });
    });
  });
});
