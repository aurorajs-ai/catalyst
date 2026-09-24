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
import { readFileSync } from 'node:fs';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render, renderString } from '../../../src/generator/engine/template-engine.js';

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

const CUSTOM_FIELDS_DIALOG_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  front: { detailMode: 'dialog' },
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

  it('requests customFieldValues in usePaginatedDataTable relations even with no FK/m2m relation (T-163 fix 1)', () => {
    // CUSTOM_FIELDS_SCHEMA has no relational properties, so before the fix no
    // `relations` entry was emitted at all and merged custom-field columns
    // rendered no data on every refetch.
    expect(rendered).to.match(/relations:\s*\(\)\s*=>\s*\(\{\s*customFieldValues:\s*true\s*\}\)/);
  });

  it('dialog-mode onEdit requests customFieldValues so the edit dialog form is seeded (T-163 fix 3)', () => {
    // Dialog mode has no m2m relation here, so before the fix onEdit() called
    // shell.fetchForEdit(id) with NO constraint at all — the edit dialog's
    // form-embed then rendered the custom-field section with no persisted
    // values.
    const dialogRendered = render(LIST_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_DIALOG_SCHEMA));
    const onEditBody = dialogRendered.split('async onEdit(')[1];
    expect(onEditBody).to.match(/fetchForEdit\(\s*\w+\.id\s*,\s*\{\s*constraint:\s*\{\s*relations:\s*\{\s*customFieldValues:\s*true\s*\}\s*\}\s*,?\s*\}\s*\)/);
  });

  it('excludes ENCRYPTED exactly once, inside customFieldDefinitions — customFieldFilterMeta carries no per-site guard', () => {
    const occurrences = rendered.match(/type === 'encrypted'/g) ?? [];
    expect(occurrences).to.have.lengthOf(1);

    const definitionsIndex = rendered.indexOf('customFieldDefinitions = computed(');
    const filterMetaIndex = rendered.indexOf('customFieldFilterMeta = computed(');
    const exclusionIndex = rendered.indexOf("type === 'encrypted'");
    expect(exclusionIndex).to.be.greaterThan(definitionsIndex);
    expect(exclusionIndex).to.be.lessThan(filterMetaIndex);
  });

  it('the single exclusion above is not tautological — removing it drops the guard from the whole file', () => {
    const original = readFileSync(LIST_TEMPLATE, 'utf8');
    const mutated = original.replace("if (definition.type === 'encrypted') return [];", '');
    expect(mutated).to.not.equal(original); // the replace actually matched something
    const mutatedRendered = renderString(mutated, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(mutatedRendered).to.not.match(/type === 'encrypted'/);
  });

  it('does not touch a module without hasCustomFields', () => {
    const plainRendered = render(LIST_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
    expect(plainRendered).to.not.contain('CustomFieldCatalogService');
    expect(plainRendered).to.not.contain('mergeCustomFieldColumns');
    expect(plainRendered).to.not.contain('resolveCustomFieldFilter');
  });
});
