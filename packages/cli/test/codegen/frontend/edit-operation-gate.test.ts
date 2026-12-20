/**
 * Regression guard — `excludedOperations: ['updateById']` MUST suppress the
 * row-EDIT affordance from the list-component and the actions-cell: the
 * `onRequestEdit` cell-wiring input, the `onEdit()` handler (both dialog-mode
 * fetch-and-open-edit and view-mode `router.navigate(['edit', id])`), the
 * `lucidePencil` icon + its `provideIcons` registration, and the Edit button
 * in the actions dropdown.
 *
 * Companion to `create-operation-gate.test.ts` (New/`create`) and
 * `delete-operation-gate.test.ts` (row-delete/`deleteById`) — same fixtures,
 * same `withExcludedOperations` in-memory override pattern. Judgment-day
 * finding (static-graphql-documents dual review): the R1 gating covered
 * document/config/route for `updateById` but left this UI affordance
 * ungated — asymmetric with the `create` (New button) and `deleteById`
 * (delete workflow) gates already in place. A lápiz pointing at a mutation
 * the backend never implements (or that the route code-writer no longer
 * emits) is a dead click, same rationale as the other two gates.
 *
 * Fixtures: `test/codegen/frontend/__fixtures__/blueprint/iam/` (reused from
 * delete-operation-gate.test.ts — `account-delete-excluded` / `-dialog-` /
 * plain `account`; the fixture name is a placeholder, `excludedOperations`
 * is always overridden in-memory at the call site).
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
  excludedOperations: string[],
): ModuleDefinitionSchema {
  return { ...schema, excludedOperations };
}

const TEMPLATE_LIST =
  'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';
const TEMPLATE_ACTIONS_CELL =
  'frontend/module/__module_name__/features/__module_name__-list-actions-cell.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — edit-operation (updateById) gate', () => {
  // ────────────────────────────────────────────────────────────────────────────
  // LIST COMPONENT (view mode) — excludedOperations: ['updateById'] suppresses
  // the edit affordance
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list.component.ts.eta (view mode) with excludedOperations: ['updateById']", () => {
    it('(a) does NOT emit onRequestEdit cell wiring when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onRequestEdit');
      });
    });

    it('(b) does NOT emit the onEdit() view-mode navigate handler when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onEdit(');
      });
    });

    it('(c) STILL emits the table/toolbar and delete workflow (unaffected by the updateById gate)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('au-data-table');
        expect(out).to.include('onRequestDelete');
        expect(out).to.include('onDelete(');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // LIST COMPONENT (dialog mode) — excludedOperations: ['updateById'] suppresses
  // the dialog-edit path but NOT the New/create dialog path
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list.component.ts.eta (dialog mode) with excludedOperations: ['updateById']", () => {
    it('(d) does NOT emit onRequestEdit cell wiring when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onRequestEdit');
      });
    });

    it('(e) does NOT emit the async onEdit() fetch-and-open-dialog handler when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('async onEdit(');
      });
    });

    it('(f) STILL emits the New button / onNew() / onDialogSave (create unaffected by the updateById gate)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('onNew()');
        expect(out).to.include('onDialogSave(');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // ACTIONS CELL — excludedOperations: ['updateById'] suppresses the Edit button
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list-actions-cell.component.ts.eta with excludedOperations: ['updateById']", () => {
    it('(g) does NOT emit lucidePencil import when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('lucidePencil');
      });
    });

    it("(h) does NOT emit the Edit button (t('Edit')) in the dropdown when updateById is excluded", () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include("t('Edit')");
      });
    });

    it('(i) does NOT emit onRequestEdit input when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('onRequestEdit');
      });
    });

    it('(j) does NOT emit onEdit() method when updateById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('onEdit()');
      });
    });

    it('(k) STILL emits the delete button/menu (unaffected by the updateById gate)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('lucideTrash2');
        expect(out).to.include("t('Delete')");
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // BACKWARD COMPAT — schema WITHOUT exclusions must still emit the full edit UI
  // ────────────────────────────────────────────────────────────────────────────
  describe('WITHOUT excludedOperations (regression guard)', () => {
    it('(l) STILL emits onRequestEdit wiring and onEdit() in the list component when updateById is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('onRequestEdit');
        expect(out).to.include('onEdit(');
      });
    });

    it('(m) STILL emits lucidePencil, the Edit button, and onEdit() in the actions-cell when updateById is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('lucidePencil');
        expect(out).to.include("t('Edit')");
        expect(out).to.include('onEdit()');
      });
    });
  });

  // ── INVERSE GUARD — excludedOperations: ['deleteById'] MUST NOT suppress
  // the edit affordance; only `updateById` gates it.
  describe("with excludedOperations: ['deleteById'] — edit affordance is untouched", () => {
    it('(n) STILL emits onRequestEdit/onEdit() when only deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('onRequestEdit');
        expect(out).to.include('onEdit(');
      });
    });
  });
});
