/**
 * Regression guard — `excludedOperations: ['deleteById']` MUST suppress all
 * row-delete UI from the list-component and the actions-cell: the
 * HlmAlertDialog confirmation dialog, the `deleteDialog` viewChild, the
 * `<mod>ToDelete` signal, the `onDelete`/`onConfirmDelete` handlers, the
 * `lucideTrash2` icon, and the delete button in the actions dropdown.
 *
 * `deleteById` is the ONLY operation that gates row-delete UI. `delete` is
 * reserved for a future BULK-delete operation that has no UI today — no
 * template queries the `delete` gate. `excludedOperations: ['delete']`
 * MUST NOT suppress row-delete UI; the inverse-guard describes below assert
 * this explicitly, so a regression that re-couples row delete to the
 * `delete` gate is caught immediately.
 *
 * Three schemas are used. `excludedOperations` is always overridden
 * in-memory via `withExcludedOperations` — the value stored in the fixture
 * file is a placeholder, not the operation under test:
 *
 *   1. `iam/account-delete-excluded` — simple schema (view mode). Used both
 *      to assert row-delete suppression (`deleteById` excluded) and the
 *      inverse guard (`delete` excluded, row-delete UI unaffected).
 *
 *   2. `iam/account-dialog-delete-excluded` — same shape with
 *      `front.detailMode: dialog`. Asserts dialog-mode suppression with
 *      `deleteById` excluded.
 *
 *   3. `iam/account` — standard schema, no `excludedOperations` override.
 *      Asserts that the full delete UI is still emitted by default
 *      (regression / backward-compat guard).
 *
 * Fixtures: `test/codegen/frontend/__fixtures__/blueprint/iam/`.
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

/**
 * Returns a copy of `schema` with `excludedOperations` set explicitly.
 * Every test declares the operation under test at the call site instead of
 * relying on whatever value happens to be stored in the fixture file.
 */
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

/** Parse the import specifiers out of the @angular/core import line. */
function parseAngularCoreImports(out: string): string[] {
  const line = out.split('\n').find(l => l.includes("'@angular/core'"));
  if (!line) return [];
  const match = line.match(/\{([^}]+)\}/);
  if (!match) return [];
  return match[1].split(',').map(s => s.trim());
}

describe('frontend codegen — delete-operation gate', () => {
  // ────────────────────────────────────────────────────────────────────────────
  // LIST COMPONENT — excludedOperations: ['deleteById'] suppresses all row-delete UI
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list.component.ts.eta with excludedOperations: ['deleteById']", () => {
    it('(a) does NOT emit HlmAlertDialog import when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('HlmAlertDialog');
      });
    });

    it('(b) does NOT emit the <hlm-alert-dialog> confirmation block in the template when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('hlm-alert-dialog');
      });
    });

    it('(c) does NOT emit deleteDialog viewChild when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('deleteDialog');
      });
    });

    it('(d) does NOT emit <mod>ToDelete signal when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('ToDelete');
      });
    });

    it('(e) does NOT emit deleteById call when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('deleteById');
      });
    });

    it('(f) does NOT emit onDelete handler when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onDelete(');
      });
    });

    it('(g) does NOT emit onConfirmDelete handler when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onConfirmDelete');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // ACTIONS CELL — excludedOperations: ['deleteById'] suppresses delete button
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list-actions-cell.component.ts.eta with excludedOperations: ['deleteById']", () => {
    it('(h) does NOT emit lucideTrash2 import when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('lucideTrash2');
      });
    });

    it('(i) does NOT emit the delete button in the dropdown when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include("t('Delete')");
      });
    });

    it('(j) does NOT emit onRequestDelete input when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('onRequestDelete');
      });
    });

    it('(k) does NOT emit onDelete method when deleteById is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('onDelete()');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // BACKWARD COMPAT — schema WITHOUT exclusions must still emit the full delete UI
  // ────────────────────────────────────────────────────────────────────────────
  describe('__module_name__-list.component.ts.eta WITHOUT excludedOperations (regression guard)', () => {
    it('(l) STILL emits HlmAlertDialog import when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('HlmAlertDialog');
      });
    });

    it('(m) STILL emits <hlm-alert-dialog> confirmation block when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('hlm-alert-dialog');
      });
    });

    it('(n) STILL emits deleteDialog viewChild when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('deleteDialog');
      });
    });

    it('(o) STILL emits <mod>ToDelete signal when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('ToDelete');
      });
    });

    it('(p) STILL emits deleteById call when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('deleteById');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // SHOULD-FIX #1 — dead imports: signal/viewChild must NOT appear in
  // @angular/core when they have no usages (view mode + deleteById excluded)
  // ────────────────────────────────────────────────────────────────────────────
  describe('@angular/core imports — view mode + deleteById excluded', () => {
    it('(t) does NOT include signal in @angular/core import when view+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.not.include('signal');
      });
    });

    it('(u) does NOT include viewChild in @angular/core import when view+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.not.include('viewChild');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // SHOULD-FIX #2 — dialog + deleteById excluded: toast survives but
  // HlmAlertDialog/lastValueFrom/delete handlers are suppressed.
  // @angular/core: signal YES (dialog uses it), viewChild NO (delete-only).
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list.component.ts.eta with detailMode: dialog + excludedOperations: ['deleteById']", () => {
    it('(v) emits toast import when dialog+deleteById-excluded (onDialogSave needs it)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include("from '@spartan-ng/brain/sonner'");
      });
    });

    it('(w) does NOT emit HlmAlertDialog import when dialog+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('HlmAlertDialog');
      });
    });

    it('(x) does NOT emit lastValueFrom import when dialog+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('lastValueFrom');
      });
    });

    it('(y) does NOT emit deleteById call when dialog+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('deleteById');
      });
    });

    it('(z) does NOT emit onDelete( handler when dialog+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onDelete(');
      });
    });

    it('(z1) does NOT emit DeleteConfirmation when dialog+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('DeleteConfirmation');
      });
    });

    it('(z2) INCLUDES signal in @angular/core import when dialog+deleteById-excluded (dialog uses it)', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.include('signal');
      });
    });

    it('(z3) does NOT include viewChild in @angular/core import when dialog+deleteById-excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-dialog-delete-excluded'),
          ['deleteById'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.not.include('viewChild');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // ACTIONS CELL — excludedOperations: ['delete'] suppresses delete button
  // ────────────────────────────────────────────────────────────────────────────
  describe('__module_name__-list-actions-cell.component.ts.eta WITHOUT excludedOperations (regression guard)', () => {
    it('(q) STILL emits lucideTrash2 when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('lucideTrash2');
      });
    });

    it('(r) STILL emits the delete button in the dropdown when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include("t('Delete')");
      });
    });

    it('(s) STILL emits onRequestDelete input when delete is not excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('onRequestDelete');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // INVERSE GUARD — excludedOperations: ['delete'] (bulk) MUST NOT suppress
  // row-delete UI. `delete` gates a future bulk-delete operation with no UI
  // today; only `deleteById` gates row-delete UI. This is the guard that
  // catches a regression re-coupling row delete to the `delete` gate.
  // ────────────────────────────────────────────────────────────────────────────
  describe("__module_name__-list.component.ts.eta with excludedOperations: ['delete'] (bulk) — row-delete UI is untouched", () => {
    it('(a2) STILL emits HlmAlertDialog import when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('HlmAlertDialog');
      });
    });

    it('(b2) STILL emits the <hlm-alert-dialog> confirmation block when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('hlm-alert-dialog');
      });
    });

    it('(c2) STILL emits deleteDialog viewChild when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('deleteDialog');
      });
    });

    it('(d2) STILL emits <mod>ToDelete signal when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('ToDelete');
      });
    });

    it('(e2) STILL emits deleteById call when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('deleteById');
      });
    });

    it('(f2) STILL emits onDelete handler when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('onDelete(');
      });
    });

    it('(g2) STILL emits onConfirmDelete handler when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('onConfirmDelete');
      });
    });
  });

  describe("__module_name__-list-actions-cell.component.ts.eta with excludedOperations: ['delete'] (bulk) — row-delete UI is untouched", () => {
    it('(h2) STILL emits lucideTrash2 import when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('lucideTrash2');
      });
    });

    it('(i2) STILL emits the delete button in the dropdown when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include("t('Delete')");
      });
    });

    it('(j2) STILL emits onRequestDelete input when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('onRequestDelete');
      });
    });

    it('(k2) STILL emits onDelete method when only bulk delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = withExcludedOperations(
          loadSchema('iam', 'account-delete-excluded'),
          ['delete'],
        );
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('onDelete()');
      });
    });
  });
});
