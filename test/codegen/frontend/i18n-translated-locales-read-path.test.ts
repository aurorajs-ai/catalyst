/**
 * Judgment-day Fix 1 (CRITICAL): the `translatedLocales` column the backend
 * WRITES/stores (create/delete services + the base-row `translated_locales`
 * column, both strategies) must also be EXPOSED on the READ path, or the
 * translations cell's `row.original.translatedLocales` read is TS2339 in a
 * real project and always `undefined` at runtime (every language shows as
 * "missing").
 *
 * Two emission points, gated on `hasI18nProperties` (works for BOTH embedded
 * and table — the `translated_locales` base-row column exists for both, see
 * the Drizzle schema template's `i18nEmbeddedProperties.length > 0 ||
 * hasI18nTableTranslatedLocales` gate):
 *   1. GraphQL SDL read `type <Aggregate>` — emit `translatedLocales:
 *      [GraphQLString!]` (server-managed, read-only; NOT on any input).
 *   2. Frontend `.graphql.ts` `fields` selection — select `translatedLocales`
 *      so the query actually requests it.
 *
 * A non-i18n module must emit NEITHER.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_SDL = `${TEMPLATES_DIR}/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`;
const TEMPLATE_FRONT_GRAPHQL = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`;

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

function tableSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'CommonCountry',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      { maxLength: 2, name: 'iso3166Alpha2', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'common',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'table',
    moduleName: 'country',
    moduleNames: 'countries',
  };
}

function embeddedSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamRole',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 255, name: 'label', nullable: true, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'role',
    moduleNames: 'roles',
  };
}

function plainSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamPermission',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'permission',
    moduleNames: 'permissions',
  };
}

describe('codegen — translatedLocales read path (judgment-day Fix 1)', () => {
  describe('GraphQL SDL read type', () => {
    it('table i18n module: read type exposes translatedLocales, inputs do NOT', () => {
      const rendered = render(TEMPLATE_SDL, buildTemplateData(tableSchema()));
      const typeBlock = rendered.match(/type CommonCountry\s*\{([\s\S]*?)\}/);
      expect(typeBlock, 'aggregate type block must be present').to.not.be.null;
      expect(typeBlock![1]).to.match(/translatedLocales:\s*\[GraphQLString!\]/);

      for (const re of [/input CommonCreateCountryInput\s*\{([\s\S]*?)\}/, /input CommonUpdateCountryByIdInput\s*\{([\s\S]*?)\}/]) {
        const block = rendered.match(re);
        expect(block, `input block ${re} must be present`).to.not.be.null;
        expect(block![1]).to.not.contain('translatedLocales');
      }
    });

    it('embedded i18n module: read type exposes translatedLocales too', () => {
      const rendered = render(TEMPLATE_SDL, buildTemplateData(embeddedSchema()));
      const typeBlock = rendered.match(/type IamRole\s*\{([\s\S]*?)\}/);
      expect(typeBlock, 'aggregate type block must be present').to.not.be.null;
      expect(typeBlock![1]).to.match(/translatedLocales:\s*\[GraphQLString!\]/);
    });

    it('non-i18n module: read type does NOT expose translatedLocales', () => {
      const rendered = render(TEMPLATE_SDL, buildTemplateData(plainSchema()));
      expect(rendered).to.not.contain('translatedLocales');
    });
  });

  describe('frontend .graphql.ts fields selection', () => {
    it('table i18n module: fields selects translatedLocales', () => {
      const rendered = render(TEMPLATE_FRONT_GRAPHQL, buildTemplateData(tableSchema()));
      const fieldsBlock = rendered.match(
        /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
      );
      expect(fieldsBlock, 'fragment const must be present').to.not.be.null;
      expect(fieldsBlock![1]).to.contain('translatedLocales');
    });

    it('embedded i18n module: fields selects translatedLocales too', () => {
      const rendered = render(TEMPLATE_FRONT_GRAPHQL, buildTemplateData(embeddedSchema()));
      const fieldsBlock = rendered.match(
        /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
      );
      expect(fieldsBlock, 'fragment const must be present').to.not.be.null;
      expect(fieldsBlock![1]).to.contain('translatedLocales');
    });

    it('non-i18n module: fields does NOT select translatedLocales', () => {
      const rendered = render(TEMPLATE_FRONT_GRAPHQL, buildTemplateData(plainSchema()));
      expect(rendered).to.not.contain('translatedLocales');
    });
  });

  /* Adversarial review finding 1 (CRITICAL, fix/i18n-embedded-form): the
     fields fragment built the isI18n field's selection off the raw scalar
     name (toCamelCase(prop.name)) for EVERY strategy — but the embedded
     GraphQL SDL read type exposes ONLY the derived map key (`labelI18n`),
     never the scalar (`label`). Selecting a field the SDL doesn't expose
     fails GraphQL validation at runtime for every list/detail query, and it
     starved the form's submit-merge base (`this.initial()?.labelI18n`) —
     which the query never fetched — silently erasing every OTHER locale on
     save. Table strategy is unaffected: its scalar IS the contract. */
  describe('embedded vs table field selection (the scalar/map key itself)', () => {
    it('embedded i18n module: fields selects the map key (labelI18n), NOT the bare scalar (label)', () => {
      const rendered = render(TEMPLATE_FRONT_GRAPHQL, buildTemplateData(embeddedSchema()));
      const fieldsBlock = rendered.match(
        /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
      );
      expect(fieldsBlock, 'fragment const must be present').to.not.be.null;

      const lines = fieldsBlock![1].split('\n').map((line) => line.trim());
      expect(lines).to.include('labelI18n');
      expect(lines).to.not.include('label');
    });

    it('table i18n module: fields still selects the bare scalar (name) — the scalar IS the contract', () => {
      const rendered = render(TEMPLATE_FRONT_GRAPHQL, buildTemplateData(tableSchema()));
      const fieldsBlock = rendered.match(
        /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
      );
      expect(fieldsBlock, 'fragment const must be present').to.not.be.null;

      const lines = fieldsBlock![1].split('\n').map((line) => line.trim());
      expect(lines).to.include('name');
      expect(lines).to.not.include('nameI18n');
    });

    it('non-i18n module: fields is unaffected (no-regression)', () => {
      const rendered = render(TEMPLATE_FRONT_GRAPHQL, buildTemplateData(plainSchema()));
      const fieldsBlock = rendered.match(
        /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
      );
      expect(fieldsBlock, 'fragment const must be present').to.not.be.null;

      const lines = fieldsBlock![1].split('\n').map((line) => line.trim());
      expect(lines).to.include('name');
    });
  });
});
