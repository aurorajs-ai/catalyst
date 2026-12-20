/**
 * Regression guard — a phantom field must NOT corrupt the SPEC-14 form
 * layout accounting. Three independent kinds of phantom, one shared cause:
 * `getDefaultSpan` falls through to its `default: 12` case for a type that
 * has no dedicated case, WHILE `dispatchField` has no branch to render it —
 * before `isFormFieldRenderable` unified the two, the field still consumed a
 * full-width slot in the auto-expand accounting. That phantom slot pushed the
 * LAST real field onto an incomplete final row, where auto-expand stretched
 * it to `md:col-span-12` — ignoring its declared `widget.span`.
 *
 * Real-world case: `production-planning/equipment.processes` (array/jsonb, no
 * widget). Its presence made `roomId` (declared span 6) render full width.
 *
 * Fixture `production-planning/equipment` mirrors that shape:
 *   name(8) · processes(array/jsonb, phantom) · type(enum, 4) ·
 *   productionCenter(6) · room(6, last).
 * With the phantom dropped the real spans pack into two full rows
 * [8+4] and [6+6], so nothing is expanded and `room` keeps span 6.
 *
 * `equipment-jsonb-phantom` and `equipment-relationship-phantom` are the same
 * shape with the phantom replaced by a bare `jsonb` scalar and a many-to-many
 * `relationship` with no widget respectively — neither has a `dispatchField`
 * branch, so both must be dropped the same way the array case already is.
 * (One-to-many, not many-to-many, would NOT reproduce this: `isAllowProperty`
 * already drops a one-to-many relationship by default, independent of
 * dispatch — many-to-many is allowed by default, so an undeclared widget is
 * the genuine phantom-slot case.)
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

describe('frontend codegen — phantom fields do not corrupt form layout', () => {
  describe('array (no widget, non-enum arrayOptions)', () => {
    it('(a) does not render the phantom array field', () => {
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

  describe('jsonb (no widget)', () => {
    it('(a) does not render the phantom jsonb field', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'equipment-jsonb-phantom');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('signalForm.metadata');
        // Witness: the real fields DO bind, so the assertion above cannot pass
        // vacuously just because the whole form failed to render.
        expect(out).to.include('signalForm.name');
      });
    });

    it('(b) the last real field keeps its declared span (no auto-expand to full width)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'equipment-jsonb-phantom');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('md:col-span-12');
        expect(out).to.include('md:col-span-6');
      });
    });
  });

  describe('relationship (many-to-many, no widget)', () => {
    it('(a) does not render the phantom relationship field', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'equipment-relationship-phantom');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // getPropertyName (property-mappers.ts) renames a many-to-many
        // property to `<singularName>Ids` — the control the generator would
        // actually bind if the phantom rendered.
        expect(out).to.not.include('signalForm.relatedEquipmentIds');
        // Witness: the real fields DO bind, so the assertion above cannot pass
        // vacuously just because the whole form failed to render.
        expect(out).to.include('signalForm.name');
      });
    });

    it('(b) the last real field keeps its declared span (no auto-expand to full width)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('production-planning', 'equipment-relationship-phantom');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.not.include('md:col-span-12');
        expect(out).to.include('md:col-span-6');
      });
    });
  });
});
