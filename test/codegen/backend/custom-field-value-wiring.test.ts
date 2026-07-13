/**
 * Backend codegen — GraphQL field + resolver stub + FieldSchema relation
 * entry for `hasCustomFields: true` modules (add-custom-fields change,
 * group 1, tasks 1.5/1.6/1.7; design.md D2, points 4 and 5).
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const GRAPHQL_TEMPLATE = templatePath(
  'backend',
  '@api',
  '__module_name__',
  'graphql',
  '__bounded_context_name__-__module_name__.graphql.eta',
);

const FIELD_SCHEMA_TEMPLATE = templatePath(
  'backend',
  '@app',
  '__module_name__',
  'domain',
  '__bounded_context_name__-__module_name__.field-schema.ts.eta',
);

const CUSTOM_FIELD_VALUE_RESOLVER_TEMPLATE = templatePath(
  'backend',
  '@api',
  '__module_name__',
  'resolvers',
  '__bounded_context_name__-__module_name__-custom-field-value.resolver.ts.eta',
);

const CUSTOM_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'custom-fields-sample',
  moduleNames: 'custom-fields-samples',
};

const TAG_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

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

describe('backend codegen — customFieldValues GraphQL/FieldSchema/resolver wiring (hasCustomFields: true)', () => {
  describe('GraphQL customFieldValues field', () => {
    it('emits the customFieldValues field on the aggregate type', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /type IamCustomFieldsSample \{[^}]*customFieldValues: \[IamCustomFieldsSampleCustomFieldValue!\]!/s,
      );
    });

    it('emits a dedicated IamCustomFieldsSampleCustomFieldValue GraphQL type with the value columns', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/type IamCustomFieldsSampleCustomFieldValue \{/);
      expect(rendered).to.match(/id: ID!/);
      expect(rendered).to.contain('valueText: GraphQLString');
      expect(rendered).to.contain('valueNumber: GraphQLFloat');
      expect(rendered).to.contain('valueBoolean: GraphQLBoolean');
      expect(rendered).to.contain('valueOptionIds: [ID!]');
    });

    it('does NOT emit customFieldValues or the value type when hasCustomFields is absent', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(TAG_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValue');
    });

    it('does NOT emit customFieldValues or the value type when hasCustomFields is explicitly false', () => {
      const rendered = render(
        GRAPHQL_TEMPLATE,
        buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }),
      );
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValue');
    });
  });

  describe('FieldSchema customFieldValues relation entry', () => {
    it('appends a relation entry targeting the value table FieldSchema', () => {
      const rendered = render(FIELD_SCHEMA_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /\{\s*name:\s*'customFieldValues',\s*type:\s*'relation',\s*cardinality:\s*'many',\s*target:\s*\(\)\s*=>\s*IamCustomFieldsSampleCustomFieldValueFieldSchema,?\s*\}/,
      );
    });

    it('declares the IamCustomFieldsSampleCustomFieldValueFieldSchema target array', () => {
      const rendered = render(FIELD_SCHEMA_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /export const IamCustomFieldsSampleCustomFieldValueFieldSchema: FieldSchema\[\] = \[/,
      );
      expect(rendered).to.match(/name:\s*'valueText'/);
      expect(rendered).to.match(/name:\s*'valueNumber'/);
    });

    it('does NOT emit a customFieldValues relation entry or target array when hasCustomFields is absent', () => {
      const rendered = render(FIELD_SCHEMA_TEMPLATE, buildTemplateData(TAG_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValueFieldSchema');
    });

    it('does NOT emit a customFieldValues relation entry or target array when hasCustomFields is explicitly false', () => {
      const rendered = render(
        FIELD_SCHEMA_TEMPLATE,
        buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }),
      );
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValueFieldSchema');
    });
  });

  describe('customFieldValues resolver stub', () => {
    it('emits a schema-first @Resolver(\'AggregateName\') field resolver for customFieldValues', () => {
      // `@api/graphql.ts` is generated by NestJS's schema-first typescript codegen plugin: it
      // emits plain TS interfaces for object types, NOT runtime classes. `@Resolver(() =>
      // IamCustomFieldsSample)` (the code-first form) fails to compile with TS2693 ("only refers
      // to a type, but is being used as a value") because `IamCustomFieldsSample` has no runtime
      // value to reference. The schema-first string overload — `@Resolver('IamCustomFieldsSample')`
      // — is the correct form here (see @nestjs/graphql's `Resolver(name: string)` overload).
      const rendered = render(CUSTOM_FIELD_VALUE_RESOLVER_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/@Resolver\('IamCustomFieldsSample'\)/);
      expect(rendered).to.not.match(/@Resolver\(\(\)\s*=>/);
      expect(rendered).to.match(/@ResolveField\('customFieldValues'\)/);
      expect(rendered).to.match(/@Parent\(\)\s*parent:\s*IamCustomFieldsSample/);
      expect(rendered).to.match(
        /import\s*\{[^}]*\bParent\b[^}]*\bResolveField\b[^}]*\bResolver\b[^}]*\}\s*from\s*'@nestjs\/graphql'|import\s*\{[^}]*\}\s*from\s*'@nestjs\/graphql'/,
      );
    });
  });
});
