/**
 * Backend codegen — base-table index over `isI18n` columns (i18n-translations-ui
 * follow-up, backend item 3).
 *
 * Under `i18nStrategy: 'table'`, `isI18n: true` properties never emit a
 * column on the BASE table — they move to the `<agg>_i18n` companion table
 * (see `i18n-table-schema-template.test.ts`). The base schema template's
 * table-level index loop must SKIP those properties too: an index that
 * references `table.name`/`table.slug` on the base table would reference a
 * column that doesn't exist there, breaking the emitted Drizzle schema.
 *
 * Uses the realistic `common/country` fixture (enum field, several indexed
 * non-i18n columns, AND indexed `isI18n` columns `name`/`slug`) — the
 * pre-existing minimal `{ id, name, slug }` fixtures elsewhere in this suite
 * never declared `index` on the i18n fields, so they rendered clean by
 * accident and never exercised this loop.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.ts';
import { buildRealisticCountrySchema } from './__fixtures__/i18n-country-realistic.fixture.ts';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_BASE_SCHEMA = `${TEMPLATES_DIR}/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta`;

function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

describe('backend codegen — base-table index skips isI18n columns (table strategy)', () => {
  let rendered: string;

  before(() => {
    rendered = render(
      TEMPLATE_BASE_SCHEMA,
      buildTemplateData(buildRealisticCountrySchema()),
    );
  });

  it('does NOT build a table-level index over the isI18n name/slug columns', () => {
    expect(rendered).to.not.match(/\btable\.name\b/);
    expect(rendered).to.not.match(/\btable\.slug\b/);
  });

  it('still builds indexes for the non-i18n indexed columns (non-regression)', () => {
    expect(rendered).to.match(/\btable\.iso3166Alpha2\b/);
    expect(rendered).to.match(/\btable\.iso3166Alpha3\b/);
    expect(rendered).to.match(/\btable\.customCode\b/);
  });

  it('does not declare name/slug as base-table columns at all (companion-only)', () => {
    expect(rendered).to.not.match(/^\s*name:/m);
    expect(rendered).to.not.match(/^\s*slug:/m);
  });
});
