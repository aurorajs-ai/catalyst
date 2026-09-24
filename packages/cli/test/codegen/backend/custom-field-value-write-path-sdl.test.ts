/**
 * Backend codegen — write-path SDL/DTO surface for `hasCustomFields: true`
 * modules (complete-custom-fields-capability change, group 1, tasks 1.1/1.2;
 * design.md D1/D5, spec `custom-field-value-generation`).
 *
 * The create/update-by-id GraphQL inputs and REST DTOs gain an optional
 * `customFieldValues: [<Bc><Module>CustomFieldValueInput!]` field, and the
 * output relation becomes the NULLABLE `[<Aggregate>CustomFieldValue]` (a
 * breaking SDL change from the v1 non-null-list stub — spec: "customFieldValues
 * is read as an ordinary eager-loaded relation"). None of this appears for a
 * module that does not declare `hasCustomFields`.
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

const CREATE_DTO_TEMPLATE = templatePath(
  'backend',
  '@api',
  '__module_name__',
  'dto',
  '__bounded_context_name__-create-__module_name__.dto.ts.eta',
);

const UPDATE_BY_ID_DTO_TEMPLATE = templatePath(
  'backend',
  '@api',
  '__module_name__',
  'dto',
  '__bounded_context_name__-update-__module_name__-by-id.dto.ts.eta',
);

const DTO_INDEX_TEMPLATE = templatePath('backend', '@api', '__module_name__', 'dto', 'index.ts.eta');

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
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

describe('backend codegen — write-path SDL/DTO surface (hasCustomFields: true)', () => {
  describe('GraphQL', () => {
    it('emits the output relation as a NULLABLE list, no non-null markers', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /type IamCustomFieldsSample \{[^}]*customFieldValues: \[IamCustomFieldsSampleCustomFieldValue\]\n/s,
      );
      expect(rendered).to.not.match(/customFieldValues: \[IamCustomFieldsSampleCustomFieldValue!\]!/);
    });

    it('emits a nullable valueEncrypted: GraphQLString field on the <Aggregate>CustomFieldValue type (design.md D1)', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/type IamCustomFieldsSampleCustomFieldValue \{[\s\S]*valueEncrypted: GraphQLString\n/);
      expect(rendered).to.not.match(/valueEncrypted: GraphQLString!/);
    });

    it('emits the IamCustomFieldsSampleCustomFieldValueInput type with definitionId and value', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /input IamCustomFieldsSampleCustomFieldValueInput\s*\{\s*definitionId: ID!\s*value: JSON\s*\}/,
      );
    });

    it('exposes customFieldValues on the create input', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /input IamCreateCustomFieldsSampleInput\s*\{[^}]*customFieldValues: \[IamCustomFieldsSampleCustomFieldValueInput!\][^}]*\}/s,
      );
    });

    it('exposes customFieldValues on the update-by-id input', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /input IamUpdateCustomFieldsSampleByIdInput\s*\{[^}]*customFieldValues: \[IamCustomFieldsSampleCustomFieldValueInput!\][^}]*\}/s,
      );
    });

    it('emits none of this for a module without hasCustomFields', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(TAG_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValue');
    });
  });

  describe('REST create DTO', () => {
    it('documents customFieldValues as an optional array field', () => {
      const rendered = render(CREATE_DTO_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/customFieldValues\?:\s*IamCustomFieldsSampleCustomFieldValueInputDto\[\]/);
      expect(rendered).to.match(/@ApiProperty\(\{[^}]*type:\s*\[?\s*IamCustomFieldsSampleCustomFieldValueInputDto/s);
    });

    it('does NOT add the field for a module without hasCustomFields', () => {
      const rendered = render(CREATE_DTO_TEMPLATE, buildTemplateData(TAG_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValue');
    });
  });

  describe('REST update-by-id DTO', () => {
    it('documents customFieldValues as an optional array field', () => {
      const rendered = render(UPDATE_BY_ID_DTO_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/customFieldValues\?:\s*IamCustomFieldsSampleCustomFieldValueInputDto\[\]/);
    });

    it('does NOT add the field for a module without hasCustomFields', () => {
      const rendered = render(UPDATE_BY_ID_DTO_TEMPLATE, buildTemplateData(TAG_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('CustomFieldValue');
    });
  });

  describe('REST DTO barrel (dto/index.ts.eta)', () => {
    it('re-exports the custom-field-value input DTO from the sibling file', () => {
      const rendered = render(DTO_INDEX_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(
        /export \{ IamCustomFieldsSampleCustomFieldValueInputDto \} from '\.\/iam-custom-fields-sample-custom-field-value\.dto\.js'/,
      );
    });

    it('does NOT re-export it for a module without hasCustomFields', () => {
      const rendered = render(DTO_INDEX_TEMPLATE, buildTemplateData(TAG_SCHEMA));
      expect(rendered).to.not.contain('CustomFieldValue');
    });

    it('does NOT re-export it when hasCustomFields is explicitly false', () => {
      const rendered = render(
        DTO_INDEX_TEMPLATE,
        buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }),
      );
      expect(rendered).to.not.contain('CustomFieldValue');
    });
  });
});
