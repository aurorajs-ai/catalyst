/**
 * complete-m2m-dialog-mode-emission — group 1 (D1.1, confirmation).
 *
 * The three many-to-many FORM widgets (`multiple-select`,
 * `multiple-search-select`, `async-multiple-search-select`) already render in
 * `front.detailMode: 'dialog'` — no gate keyed on detailMode excludes them
 * (only `grid-select-multiple-elements`/`grid-elements-manager` are excluded
 * from the form dispatch, in EVERY detailMode). These tests are a
 * CONFIRMATION suite (task 1.3): they must pass WITHOUT any template change —
 * if one fails, a hidden gate breaks the widget in dialog mode and fixing it
 * enters scope (see design.md D1.1). They fix the contract so a future change
 * cannot regress it silently.
 *
 * Fixture: `test/codegen/frontend/__fixtures__/cliter/iam/dialog-m2m.aurora.yaml`
 * — `front.detailMode: dialog` with two m2m properties: `tags`
 * (`multiple-select`, non-nullable) and `permissions`
 * (`async-multiple-search-select`, nullable).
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
const TEMPLATE_LIST =
  'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — m2m form widgets render in dialog mode (D1.1 confirmation)', () => {
  describe('multiple-select (tags, non-nullable)', () => {
    it('form binds the multiple-select to the tagIds FormControl and declares tagOptions', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('[formField]="signalForm.tagIds"');
        expect(out).to.include('hlm-select-multiple');
        expect(out).to.include('readonly tagOptions = input<IamTag[]>([]);');
        expect(out).to.include('tagIds: string[];');
      });
    });

    it('form applies required + minLength(path, 1) for the non-nullable relation', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.match(/required\(path\.tagIds\);\s*\n\s*minLength\(path\.tagIds, 1\);/);
      });
    });

    it('form projects init.tags to tagIds via a null-guarded flatMap', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          "tagIds: (init?.tags ?? []).flatMap((item) => (item?.id ? [item.id] : [])),",
        );
      });
    });

    it('dialog list shell forwards [tagOptions] to the embedded form', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('[tagOptions]="tagOptions()"');
      });
    });
  });

  describe('async-multiple-search-select (permissions, nullable)', () => {
    it('form renders au-async-multiple-search-select bound to permissionIds', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('<au-async-multiple-search-select');
        expect(out).to.include('[formField]="signalForm.permissionIds"');
        expect(out).to.include('permissionIds: string[];');
      });
    });

    it('form does NOT apply required/minLength to the nullable relation', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('required(path.permissionIds)');
        expect(out).to.not.include('minLength(path.permissionIds');
      });
    });

    it('list instantiates useAsyncSearchList for the async relation', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('useAsyncSearchList<IamPermission>');
        expect(out).to.include('protected readonly permission = useAsyncSearchList');
      });
    });

    it('dialog list shell forwards [permissionOptions] / [permissionLoading] / (permissionSearch) / (permissionLoadMore) to the embedded form', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'dialog-m2m');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('[permissionOptions]="permission.options()"');
        expect(out).to.include('[permissionLoading]="permission.loading()"');
        expect(out).to.include('(permissionSearch)="permission.onSearch($event)"');
        expect(out).to.include('(permissionLoadMore)="permission.onLoadMore()"');
      });
    });
  });
});
