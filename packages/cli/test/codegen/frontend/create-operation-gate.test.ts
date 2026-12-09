/**
 * Regression guard — `excludedOperations: ['create']` MUST suppress the
 * "New <Aggregate>" affordance from the list-component: the `routerLink="new"`
 * anchor (view mode) / the dialog-mode New button + `onNew()` handler, and
 * the `lucidePlus` icon + its provideIcons registration when nothing else on
 * the page still needs it.
 *
 * Companion to `delete-operation-gate.test.ts` (same fixtures, same
 * `withExcludedOperations` in-memory override pattern) — see that file's
 * header for the general rationale (static-graphql-documents R1 follow-up:
 * a "New" button pointing at a route the code-writer no longer emits, or a
 * mutation the backend never implements, is a dead click).
 *
 * Fixtures: `test/codegen/frontend/__fixtures__/blueprint/iam/` (reused from
 * delete-operation-gate.test.ts — `account-delete-excluded` / `-dialog-` /
 * plain `account`; the fixture name is a placeholder, `excludedOperations`
 * is always overridden in-memory at the call site).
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

function withExcludedOperations(
  schema: ModuleDefinitionSchema,
  excludedOperations: NonNullable<ModuleDefinitionSchema['excludedOperations']>,
): ModuleDefinitionSchema {
  return { ...schema, excludedOperations };
}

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

describe('frontend codegen — create-operation gate', () => {
  describe("__module_name__-list.component.ts.eta (view mode) with excludedOperations: ['create']", () => {
    it('(a) does NOT emit the routerLink="new" anchor when create is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['create'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('routerLink="new"');
      });
    });

    it('(b) STILL emits the table/toolbar (unaffected by the create gate)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['create'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('au-data-table');
        expect(out).to.include('au-table-search');
      });
    });
  });

  describe("__module_name__-list.component.ts.eta (dialog mode) with excludedOperations: ['create']", () => {
    it('(c) does NOT emit the New button / onNew() handler when create is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['create'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onNew()');
        expect(out).to.not.include('(click)="onNew()"');
      });
    });

    it('(d) STILL emits the create/edit dialog shell and onEdit/onDialogSave (edit unaffected by the create gate)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['create'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('hlm-dialog');
        expect(out).to.include('onEdit(');
        expect(out).to.include('onDialogSave(');
      });
    });
  });

  describe('__module_name__-list.component.ts.eta WITHOUT excludedOperations (regression guard)', () => {
    it('(e) STILL emits routerLink="new" when create is not excluded (view mode)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('routerLink="new"');
      });
    });
  });

  // add-excluded-operation-layers: the New affordance belongs to the `ui` layer.
  describe('layer-qualified create exclusion', () => {
    it('(g) create excluded from [api, ui]: no routerLink="new" anchor (view mode), table and toolbar untouched', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(loadSchema('iam', 'account-delete-excluded'), [
          { layers: ['api', 'ui'], operation: 'create' },
        ]);
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('routerLink="new"');
        expect(out).to.include('au-data-table');
      });
    });

    it('(h) create excluded from [api, ui]: no New button nor onNew() handler (dialog mode), dialog shell and edit intact', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(loadSchema('iam', 'account-dialog-delete-excluded'), [
          { layers: ['api', 'ui'], operation: 'create' },
        ]);
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onNew()');
        expect(out).to.include('hlm-dialog');
        expect(out).to.include('onEdit(');
        expect(out).to.include('onDialogSave(');
      });
    });

    it('(i) create excluded from [api] only: the New anchor is still emitted (view mode)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(loadSchema('iam', 'account-delete-excluded'), [
          { layers: ['api'], operation: 'create' },
        ]);
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('routerLink="new"');
      });
    });

    it('(j) create excluded from [api] only: the New button and onNew() are still emitted (dialog mode)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(loadSchema('iam', 'account-dialog-delete-excluded'), [
          { layers: ['api'], operation: 'create' },
        ]);
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('onNew()');
      });
    });
  });

  // ── INVERSE GUARD — excludedOperations: ['updateById'] MUST NOT suppress
  // the New button; only `create` gates it.
  describe("__module_name__-list.component.ts.eta with excludedOperations: ['updateById'] — New button is untouched", () => {
    it('(f) STILL emits routerLink="new" when only updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('routerLink="new"');
      });
    });
  });
});
