/**
 * Detail shell: async-search-select seed.
 *
 * The resolver seeds an async relation with only the FIRST PAGE of options, and the select shows
 * a value only when it is among its options. The detail shell therefore prepends the record's
 * linked relation (deduped by id) to that seed, so the field is not empty when the linked record
 * is outside the first page.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const TEMPLATE_DETAIL = 'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';

const asAsync = (schema: ModuleDefinitionSchema): ModuleDefinitionSchema => ({
  ...schema,
  aggregateProperties: schema.aggregateProperties.map((p) =>
    p.widget ? { ...p, widget: { ...p.widget, type: WidgetType.ASYNC_SEARCH_SELECT } } : p,
  ),
});

function renderDetail(override?: (schema: ModuleDefinitionSchema) => ModuleDefinitionSchema): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const loaded = loadSchema('iam', 'embed-parent-fk-widget');
    const schema = override ? override(loaded) : loaded;
    return render(TEMPLATE_DETAIL, {
      gender: GENDER,
      genderKey: 'M',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
  } finally {
    process.chdir(previous);
  }
}

function asyncListBlock(out: string, rel: string): string {
  const match = out.match(new RegExp(`readonly ${rel} = useAsyncSearchList<[\\s\\S]*?\\n  \\}\\);`));
  expect(match, `${rel} useAsyncSearchList block must be present`).to.not.be.null;
  return match![0];
}

describe('frontend codegen — async-search-select seeds the linked relation', () => {
  it('prepends the item relation to the first-page options, deduped by id', () => {
    const block = asyncListBlock(renderDetail(asAsync), 'role');

    expect(block).to.include('?.item?.role');
    expect(block).to.include('roleOptions');
    expect(block).to.match(/\.some\(\(?\w+\)? => \w+\.id === \w+\.id\)/);
  });

  it('keeps a sync relation untouched', () => {
    const out = renderDetail();

    expect(out).to.not.include('useAsyncSearchList');
    expect(out).to.include('readonly roleOptions = signal<');
  });
});
