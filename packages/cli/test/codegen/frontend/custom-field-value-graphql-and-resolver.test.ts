/**
 * Frontend codegen — GraphQL document + detail resolver wiring for
 * `hasCustomFields: true` modules (complete-custom-fields-capability
 * change, group 2, task 2.1; design.md D7, spec
 * `custom-field-value-frontend`).
 *
 * The shared `<Aggregate>Fields` fragment selects
 * `customFieldValues { id definitionId value* }`, and the generated detail
 * resolver adds `customFieldValues: true` to `constraint.relations` so the
 * relation actually hydrates on read.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render, renderString } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const GRAPHQL_TEMPLATE = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`;
const RESOLVERS_TEMPLATE = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;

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

// isI18n + hasCustomFields (T-163 finding 2): the NewResolver's guide fetch
// (new/:id/:langId) reads the base-language row to seed the translation
// form — it must ALSO carry customFieldValues, or the capture form renders
// empty on first load even though the row already has values.
const CUSTOM_FIELDS_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_SCHEMA.aggregateProperties,
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
  ],
  i18nStrategy: 'table',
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

describe('frontend codegen — GraphQL document + detail resolver (hasCustomFields: true)', () => {
  describe('GraphQL fragment', () => {
    it('selects customFieldValues { id definitionId value* } subfields', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /fragment IamCustomFieldsSampleFields on IamCustomFieldsSample \{[\s\S]*customFieldValues \{[\s\S]*id[\s\S]*definitionId[\s\S]*valueText[\s\S]*valueNumber[\s\S]*valueDate[\s\S]*valueBoolean[\s\S]*valueOptionId[\s\S]*valueOptionIds[\s\S]*\}/,
      );
    });

    it('does NOT select customFieldValues for a module without hasCustomFields', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
    });

    // add-encrypted-custom-field-type, design.md M2/D4: the fragment's customFieldValues block is
    // a HARDCODED list, not built from getCustomFieldValueProperties — adding valueEncrypted to
    // the property list must NOT select it. Proven non-tautological below: the same assertion
    // fails once the template is mutated to add the field (design.md M2's own proof requirement).
    it('does NOT select valueEncrypted, still selects id/definitionId (design.md M2/D4)', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const customFieldValuesBlock = rendered.match(/customFieldValues \{([\s\S]*?)\}/)?.[1] ?? '';
      expect(customFieldValuesBlock).to.contain('id\n');
      expect(customFieldValuesBlock).to.contain('definitionId\n');
      expect(customFieldValuesBlock).to.not.contain('valueEncrypted');
    });

    it('the assertion above is not tautological — it fails if the template selected valueEncrypted', () => {
      const original = readFileSync(GRAPHQL_TEMPLATE, 'utf8');
      const mutated = original.replace('    valueOptionIds\n', '    valueOptionIds\n    valueEncrypted\n');
      expect(mutated).to.not.equal(original); // the replace actually matched something
      const rendered = renderString(mutated, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.contain('valueEncrypted');
    });
  });

  describe('detail resolver', () => {
    it('adds customFieldValues: true to constraint.relations', () => {
      const rendered = render(RESOLVERS_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/constraint:\s*\{\s*relations:\s*\{[^}]*customFieldValues:\s*true[^}]*\}\s*\}/);
    });

    it('does NOT touch the resolver for a module without hasCustomFields', () => {
      const rendered = render(RESOLVERS_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
    });
  });

  describe('list resolver — pagination preload (T-163 fix 1)', () => {
    it('the plain (non-relational) ListResolver requests customFieldValues via constraint.relations', () => {
      // CUSTOM_FIELDS_SCHEMA has no FK/m2m relation, so ListResolver takes the
      // `!hasRelational` branch. Before the fix, that branch's queryPaginate
      // call had no `constraint` at all, so the route-resolved first page
      // never carried customFieldValues. Scope strictly to the ListResolver
      // export body (up to the next `export const`) so the already-fixed
      // DetailResolver body below it cannot make this assertion pass by
      // accident.
      const rendered = render(RESOLVERS_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const afterListResolver = rendered.split('ListResolver:')[1];
      const listResolverBody = afterListResolver.slice(0, afterListResolver.indexOf('\nexport const'));
      // The constraint now mirrors the parsed where (so the total counts the filtered rows) and
      // keeps the relations when there is no where.
      expect(listResolverBody).to.match(/:\s*\{\s*relations:\s*\{\s*customFieldValues:\s*true\s*\}\s*\}/);
      expect(listResolverBody).to.match(/\{\s*where,\s*relations:\s*\{\s*customFieldValues:\s*true\s*\}\s*\}/);
    });

    it('does NOT touch the ListResolver for a module without hasCustomFields', () => {
      const rendered = render(RESOLVERS_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
    });
  });

  describe('NewResolver guide fetch — isI18n + hasCustomFields (T-163 finding 2)', () => {
    it("the new/:id/:langId guide fetch requests customFieldValues via constraint.relations", () => {
      const rendered = render(RESOLVERS_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_I18N_SCHEMA));
      const afterNewResolver = rendered.split('NewResolver:')[1];
      const newResolverBody = afterNewResolver.slice(0, afterNewResolver.indexOf('\nexport const'));
      expect(newResolverBody).to.match(
        /constraint:\s*\{\s*relations:\s*\{\s*customFieldValues:\s*true\s*\}\s*\}/,
      );
    });
  });
});
