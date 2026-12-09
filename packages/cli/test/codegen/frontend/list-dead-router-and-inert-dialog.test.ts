/**
 * harden-generator-emission-contract (section 5, follow-ups #6 and #7):
 *
 * - **Dead `Router`** — `__module_name__-list.component.ts.eta` gated the
 *   `Router` import and `inject(Router)` on `!isDialog` alone (lines 147 and
 *   441-443 at the time this was measured), but the ONLY caller,
 *   `onEdit()`'s `this.router.navigate([... 'edit', id])`, lives inside a
 *   `!updateByIdExcluded` block. A view-mode module with `updateById`
 *   excluded therefore emitted an unused `private readonly router =
 *   inject(Router)`.
 * - **Inert dialog** — the `<hlm-dialog>` block, its state signals
 *   (`dialogOpen`/`dialogMode`/`dialogInitial`), `onDialogSave()`, and the
 *   embedded `<au-<mod>-form/>` were gated on `isDialog` alone. With `create`
 *   AND `updateById` both excluded, `onNew()` and `onEdit()` are both gated
 *   away, so nothing can ever open the dialog — dead code that also pulled in
 *   `useAggregateShell` when the degenerate case only needs `useGraphqlList`.
 *
 * Fixtures reused from `edit-operation-gate.test.ts` /
 * `delete-operation-gate.test.ts` (`test/codegen/frontend/__fixtures__/blueprint/iam/`):
 * `account-delete-excluded` (view mode) and `account-dialog-delete-excluded`
 * (dialog mode) — `excludedOperations` is always overridden in-memory here.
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

describe('frontend codegen — dead Router and inert dialog (section 5)', () => {
  describe('Router gate (follow-up #6)', () => {
    it('(a) view mode + updateById excluded: NO Router import, NO router injection', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.match(/\bRouter\b/);
        expect(out).to.not.include('inject(Router)');
      });
    });

    it('(complementary) view mode + updateById allowed: Router import AND injection present', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.match(/\bRouter\b/);
        expect(out).to.include('inject(Router)');
      });
    });
  });

  describe('inert dialog gate (follow-up #7)', () => {
    it('(b) dialog mode + create AND updateById excluded: no dialog block, no state signals, no onDialogSave(), useGraphqlList not useAggregateShell', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['create', 'updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('hlm-dialog');
        expect(out).to.not.include('dialogOpen');
        expect(out).to.not.include('dialogMode');
        expect(out).to.not.include('dialogInitial');
        expect(out).to.not.include('onDialogSave');
        expect(out).to.not.include('onNew()');
        expect(out).to.not.include('useAggregateShell');
        expect(out).to.include('useGraphqlList');
        expect(out).to.not.include('AccountDialogDeleteExcludedFormComponent');
      });
    });

    it('(complementary) dialog mode + create allowed: dialog block, state signals and onDialogSave() ARE emitted', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          [],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('hlm-dialog');
        expect(out).to.include('dialogOpen');
        expect(out).to.include('dialogMode');
        expect(out).to.include('dialogInitial');
        expect(out).to.include('onDialogSave');
        expect(out).to.include('useAggregateShell');
        expect(out).to.not.include('useGraphqlList');
      });
    });

    // add-excluded-operation-layers: the dialog affordances belong to the `ui` layer.
    it('dialog mode + create excluded from [api, ui] AND updateById excluded: no dialog, useGraphqlList not useAggregateShell', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(loadSchema('iam', 'account-dialog-delete-excluded'), [
          { layers: ['api', 'ui'], operation: 'create' },
          'updateById',
        ]);
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('hlm-dialog');
        expect(out).to.not.include('onDialogSave');
        expect(out).to.not.include('onNew()');
        expect(out).to.not.include('useAggregateShell');
        expect(out).to.include('useGraphqlList');
      });
    });

    it('dialog mode + create excluded from [api] only AND updateById excluded: the New affordance keeps the dialog alive', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(loadSchema('iam', 'account-dialog-delete-excluded'), [
          { layers: ['api'], operation: 'create' },
          'updateById',
        ]);
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('hlm-dialog');
        expect(out).to.include('onNew()');
        expect(out).to.include('useAggregateShell');
      });
    });

    it('dialog mode + only updateById excluded (create allowed): dialog stays alive (onNew/onDialogSave present, onEdit absent)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['updateById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('hlm-dialog');
        expect(out).to.include('onNew()');
        expect(out).to.include('onDialogSave');
        expect(out).to.not.include('async onEdit(');
      });
    });
  });
});
