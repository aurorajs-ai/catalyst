/**
 * Regression guard — excludedOperations: ['delete'] MUST suppress all
 * delete-related UI from the list-component and the actions-cell.
 *
 * Problem (northwind/shipment): the list-component template emitted the
 * HlmAlertDialog confirmation dialog, the `deleteDialog` viewChild, the
 * `<mod>ToDelete` signal, and the `onDelete`/`onConfirmDelete` handlers
 * unconditionally — regardless of `excludedOperations`. The build failed
 * because HlmAlertDialog and related imports had no usage when delete was
 * excluded.
 *
 * Two schemas are tested:
 *
 *   1. `iam/account-delete-excluded` — simple schema with
 *      `excludedOperations: ['delete']`. Asserts that the list-component and
 *      the actions-cell strip all delete artefacts.
 *
 *   2. `iam/account` — standard schema without exclusions. Asserts that the
 *      full delete UI is still emitted (regression / backward-compat guard).
 *
 * Fixture: `test/codegen/frontend/__fixtures__/cliter/iam/account-delete-excluded.aurora.yaml`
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
  // LIST COMPONENT — excludedOperations: ['delete'] suppresses all delete UI
  // ────────────────────────────────────────────────────────────────────────────
  describe('__module_name__-list.component.ts.eta with excludedOperations: [delete]', () => {
    it('(a) does NOT emit HlmAlertDialog import when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('HlmAlertDialog');
      });
    });

    it('(b) does NOT emit the <hlm-alert-dialog> confirmation block in the template when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('hlm-alert-dialog');
      });
    });

    it('(c) does NOT emit deleteDialog viewChild when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('deleteDialog');
      });
    });

    it('(d) does NOT emit <mod>ToDelete signal when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('ToDelete');
      });
    });

    it('(e) does NOT emit deleteById call when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('deleteById');
      });
    });

    it('(f) does NOT emit onDelete handler when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onDelete(');
      });
    });

    it('(g) does NOT emit onConfirmDelete handler when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onConfirmDelete');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // ACTIONS CELL — excludedOperations: ['delete'] suppresses delete button
  // ────────────────────────────────────────────────────────────────────────────
  describe('__module_name__-list-actions-cell.component.ts.eta with excludedOperations: [delete]', () => {
    it('(h) does NOT emit lucideTrash2 import when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('lucideTrash2');
      });
    });

    it('(i) does NOT emit the delete button in the dropdown when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include("t('Delete')");
      });
    });

    it('(j) does NOT emit onRequestDelete input when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_ACTIONS_CELL, buildTemplateData(schema));

        expect(out).to.not.include('onRequestDelete');
      });
    });

    it('(k) does NOT emit onDelete method when delete is excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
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
  // @angular/core when they have no usages (view mode + delete excluded)
  // ────────────────────────────────────────────────────────────────────────────
  describe('@angular/core imports — view mode + delete excluded', () => {
    it('(t) does NOT include signal in @angular/core import when view+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.not.include('signal');
      });
    });

    it('(u) does NOT include viewChild in @angular/core import when view+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.not.include('viewChild');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // SHOULD-FIX #2 — dialog + delete excluded: toast survives but
  // HlmAlertDialog/lastValueFrom/delete handlers are suppressed.
  // @angular/core: signal YES (dialog uses it), viewChild NO (delete-only).
  // ────────────────────────────────────────────────────────────────────────────
  describe('__module_name__-list.component.ts.eta with detailMode: dialog + excludedOperations: [delete]', () => {
    it('(v) emits toast import when dialog+delete-excluded (onDialogSave needs it)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include("from '@spartan-ng/brain/sonner'");
      });
    });

    it('(w) does NOT emit HlmAlertDialog import when dialog+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('HlmAlertDialog');
      });
    });

    it('(x) does NOT emit lastValueFrom import when dialog+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('lastValueFrom');
      });
    });

    it('(y) does NOT emit deleteById call when dialog+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('deleteById');
      });
    });

    it('(z) does NOT emit onDelete( handler when dialog+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('onDelete(');
      });
    });

    it('(z1) does NOT emit DeleteConfirmation when dialog+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('DeleteConfirmation');
      });
    });

    it('(z2) INCLUDES signal in @angular/core import when dialog+delete-excluded (dialog uses it)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));
        const items = parseAngularCoreImports(out);

        expect(items).to.include('signal');
      });
    });

    it('(z3) does NOT include viewChild in @angular/core import when dialog+delete-excluded', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account-dialog-delete-excluded');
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
});
