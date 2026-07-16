/**
 * Frontend codegen — `front.dialogWidth` emission coverage.
 *
 * `dialog-frame.eta` emits the create/edit dialog frame for
 * `detailMode: dialog` modules. Its `<hlm-dialog-content>` class carries a
 * viewport-bounded width resolved from `front.dialogWidth` via
 * `it.filters.getDialogWidthClass(...)` — never a hard-coded literal (see
 * `openspec/changes/add-configurable-dialog-width/`). This test renders the
 * partial directly (the same way it is `include()`-d from
 * `__module_name__-list.component.ts.eta`) for each of the five tokens plus
 * the unset/default case, and asserts the exact emitted class.
 *
 * Fixture: `iam/tag` (`front.detailMode: dialog`) — `front.dialogWidth` is
 * overridden per-case directly on the loaded schema object (bypassing a
 * second on-disk YAML per token).
 *
 * IMPORTANT LIMITATION — string assertions only, not rendered pixels:
 * these tests assert the emitted CLASS STRING, not the actual rendered
 * `width`/`max-width` computed style in a browser. The `sm:max-w-none`
 * segment exists because Spartan's `HlmDialogContent` host carries a base
 * `sm:max-w-md` (max-width: 28rem/448px) that twMerge only drops when a
 * later `sm:max-w-*` utility is present in the merged class list; without
 * it, a `width` utility (a different CSS property) does NOT override that
 * cap, so every token except `sm` would silently render clipped at 448px.
 * That mechanism — twMerge conflict resolution against Spartan's actual
 * host classes — is NOT exercised by these string assertions; it was
 * verified manually in a real browser (viewport 1920px): `sm:max-w-none`
 * present → `computedMaxWidth: none`, `computedWidth` matches the token
 * (e.g. 672px for `md`), stable across content changes. Do not treat a
 * passing test here as proof the dialog renders at the correct width —
 * only as proof the correct class STRING is emitted.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  DialogWidth,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';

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

const TEMPLATE_DIALOG_FRAME = 'partials/form/dialog-frame.eta';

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

function loadDialogSchemaWithWidth(
  dialogWidth?: DialogWidth,
): ModuleDefinitionSchema {
  const schema = loadSchema('iam', 'tag');
  return {
    ...schema,
    front: {
      ...schema.front,
      dialogWidth,
    },
  };
}

const TOKEN_TO_CLASS: Record<DialogWidth, string> = {
  full: 'w-[min(95vw,90rem)] sm:max-w-none',
  lg: 'w-[min(92vw,56rem)] sm:max-w-none',
  md: 'w-[min(92vw,42rem)] sm:max-w-none',
  sm: 'w-[min(92vw,28rem)] sm:max-w-none',
  xl: 'w-[min(92vw,72rem)] sm:max-w-none',
};

describe('frontend codegen — front.dialogWidth emission (dialog-frame.eta)', () => {
  for (const token of Object.keys(TOKEN_TO_CLASS) as DialogWidth[]) {
    it(`dialogWidth: '${token}' emits <hlm-dialog-content class="max-h-[90vh] ${TOKEN_TO_CLASS[token]} overflow-y-auto">`, () => {
      withFixturesCwd(() => {
        const schema = loadDialogSchemaWithWidth(token);
        const out = render(TEMPLATE_DIALOG_FRAME, buildTemplateData(schema));

        expect(out).to.include(
          `class="max-h-[90vh] ${TOKEN_TO_CLASS[token]} overflow-y-auto"`,
        );
      });
    });
  }

  it('unset dialogWidth (undefined) falls back to the md class + sm:max-w-none', () => {
    withFixturesCwd(() => {
      const schema = loadDialogSchemaWithWidth();
      const out = render(TEMPLATE_DIALOG_FRAME, buildTemplateData(schema));

      expect(out).to.include(
        'class="max-h-[90vh] w-[min(92vw,42rem)] sm:max-w-none overflow-y-auto"',
      );
    });
  });

  it('never emits the width segment as a hard-coded literal — regression guard against the pre-fix sm:max-w-2xl class', () => {
    withFixturesCwd(() => {
      const schema = loadDialogSchemaWithWidth('lg');
      const out = render(TEMPLATE_DIALOG_FRAME, buildTemplateData(schema));

      expect(out).to.not.include('sm:max-w-2xl');
    });
  });

  it('never relies on the bare Spartan sm:max-w-md host cap — sm:max-w-none is always present to neutralize it', () => {
    withFixturesCwd(() => {
      for (const token of Object.keys(TOKEN_TO_CLASS) as DialogWidth[]) {
        const schema = loadDialogSchemaWithWidth(token);
        const out = render(TEMPLATE_DIALOG_FRAME, buildTemplateData(schema));

        expect(out).to.include('sm:max-w-none');
        // Regression guard: 'sm:max-w-md' as a standalone class (not part of
        // 'sm:max-w-none') would mean the Spartan host cap was not neutralized.
        expect(out).to.not.match(/\bsm:max-w-md\b/);
      }
    });
  });
});
