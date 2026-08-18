/**
 * Regression guard — a phantom `array` field must NOT corrupt the SPEC-14
 * form layout accounting.
 *
 * An `array` property whose `arrayOptions.type` is not `enum` and which carries
 * no widget matches no `dispatchField` branch: it renders nothing. Before the
 * fix it still passed `isRenderableField`, so it consumed a full-width slot
 * (default span 12) in the auto-expand accounting. That phantom slot pushed the
 * LAST real field onto an incomplete final row, where auto-expand stretched it
 * to `md:col-span-12` — ignoring its declared `widget.span`.
 *
 * Real-world case: `production-planning/equipment.processes` (array/jsonb, no
 * widget). Its presence made `roomId` (declared span 6) render full width.
 *
 * Fixture `production-planning/equipment` mirrors that shape:
 *   name(8) · processes(array/jsonb, phantom) · type(enum, 4) ·
 *   productionCenter(6) · room(6, last).
 * With the phantom dropped the real spans pack into two full rows
 * [8+4] and [6+6], so nothing is expanded and `room` keeps span 6.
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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — phantom array field does not corrupt form layout', () => {
  it('(a) does not render the phantom array field (no widget, non-enum arrayOptions)', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('production-planning', 'equipment');
      const out = render(TEMPLATE_FORM, buildTemplateData(schema));

      // The phantom field emits no control: nothing binds to it. Assert the
      // formField binding, not the label for attribute — hlmFieldLabel never emits
      // one, so a for assertion would pass even if the field DID render.
      expect(out).to.not.include('signalForm.processes');
      // Witness: the real fields DO bind, so the assertion above cannot pass
      // vacuously just because the whole form failed to render.
      expect(out).to.include('signalForm.name');
    });
  });

  it('(b) the last real field keeps its declared span (no auto-expand to full width)', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('production-planning', 'equipment');
      const out = render(TEMPLATE_FORM, buildTemplateData(schema));

      // With the phantom dropped, real spans [8,4,6,6] pack perfectly:
      // no field is stretched to desktop full width.
      expect(out).to.not.include('md:col-span-12');
      // Both span-6 fields survive with their declared width.
      expect(out).to.include('md:col-span-6');
    });
  });
});
