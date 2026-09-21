/**
 * Frontend codegen — custom-field column/filter/search wiring in the
 * generated list component (complete-custom-fields-capability change,
 * group 2, task 2.4; design.md D7, spec `custom-field-value-frontend`).
 *
 * For a `hasCustomFields: true` module, the generated list injects the
 * `CustomFieldCatalogService` port, feeds `mergeCustomFieldColumns` into its
 * columns, passes `resolveCustomFieldFilter` as `usePaginatedDataTable`'s
 * `resolveFilter`, and adds `CustomFieldSearchColumn`s for searchable
 * definitions to `searchableColumnIds`.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const LIST_TEMPLATE = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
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

const CUSTOM_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'custom-fields-sample',
  moduleNames: 'custom-fields-samples',
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('frontend codegen — custom-field column/filter/search wiring in the list (hasCustomFields: true)', () => {
  const rendered = render(LIST_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));

  it('injects CustomFieldCatalogService from @aurora and fetches the catalog scoped to aggregateName', () => {
    expect(rendered).to.contain('CustomFieldCatalogService');
    expect(rendered).to.match(/customFieldCatalogService\.fetch\(\s*'IamCustomFieldsSample'\s*\)/);
  });

  it('feeds mergeCustomFieldColumns into the table columns', () => {
    expect(rendered).to.contain('mergeCustomFieldColumns');
    expect(rendered).to.contain('mergeCustomFieldColumns(');
  });

  it('passes resolveCustomFieldFilter-derived resolution as resolveFilter', () => {
    expect(rendered).to.match(/resolveFilter:\s*\(filter\)\s*=>\s*resolveCustomFieldFilter\(/);
  });

  it('adds CustomFieldSearchColumns for searchable definitions to searchableColumnIds', () => {
    expect(rendered).to.contain('searchableColumnIds:');
    expect(rendered).to.match(/kind:\s*'customField'/);
  });

  it('does not touch a module without hasCustomFields', () => {
    const plainRendered = render(LIST_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
    expect(plainRendered).to.not.contain('CustomFieldCatalogService');
    expect(plainRendered).to.not.contain('mergeCustomFieldColumns');
    expect(plainRendered).to.not.contain('resolveCustomFieldFilter');
  });
});
