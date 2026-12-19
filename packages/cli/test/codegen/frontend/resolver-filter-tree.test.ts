/**
 * Typed table filters (add-typed-table-filters, design D8/D9): the generated resolver compiles the
 * parsed filter tree with the same compiler the list uses, over the module columns, and the detail
 * shell copies the tree (not a flat `columnFilters` list) into its relation tables.
 *
 * Fixtures: `iam/tag` (resolver) and `iam/role-with-gsme` (a grid-select-multiple-elements widget,
 * which is what emits the detail shell relation tables).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const MODULE_DIR = `${getTemplatesDir()}/frontend/module/__module_name__`;
const RESOLVERS_TEMPLATE = `${MODULE_DIR}/data-access/__module_name__.resolvers.ts.eta`;
const DETAIL_TEMPLATE = `${MODULE_DIR}/features/__module_name__-detail.component.ts.eta`;

function renderFixture(template: string, moduleName: string): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema: ModuleDefinitionSchema = loadSchema('iam', moduleName);
    return render(template, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: schema.i18nStrategy ?? 'embedded',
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

describe('frontend codegen — filter tree in resolver and detail', () => {
  describe('resolvers template', () => {
    const out = renderFixture(RESOLVERS_TEMPLATE, 'tag');

    it('compiles the tree over the module columns', () => {
      expect(out).to.include('buildFilterWhere(state.filter, columns)');
    });

    it('no longer adapts the tree to a flat filter list', () => {
      expect(out).to.not.include('toColumnFilters');
    });
  });

  describe('detail template', () => {
    const out = renderFixture(DETAIL_TEMPLATE, 'role-with-gsme');

    it('copies the tree into the linked and candidates tables', () => {
      expect(out).to.match(/LinkedTable\.filters\.set\(state\.filter\);/);
      expect(out).to.match(/CandidatesTable\.filters\.set\(state\.filter\);/);
    });

    it('no longer reads columnFilters', () => {
      expect(out).to.not.include('columnFilters');
    });
  });
});
