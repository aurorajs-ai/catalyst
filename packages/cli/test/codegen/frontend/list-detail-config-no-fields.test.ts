/**
 * `static-graphql-documents` D3: the `fields` string is gone (replaced by a
 * real GraphQL fragment spread inside each operation, see
 * `graphql-fragment-emission.test.ts`), so `<MOD>_LIST_CONFIG` /
 * `<MOD>_DETAIL_CONFIG` no longer import or carry a `fields` field — the
 * fetchers now use the passed `TypedDocumentNode` as-is, with no runtime
 * composition to feed.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_LIST_CONFIG = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.list-config.ts.eta`;
const TEMPLATE_DETAIL_CONFIG = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.detail-config.ts.eta`;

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

describe('frontend codegen — list-config/detail-config drop `fields` (D3)', () => {
  const schema = plainSchema();

  describe('list-config.ts.eta', () => {
    const out = render(TEMPLATE_LIST_CONFIG, buildTemplateData(schema));

    it('PERMISSION_LIST_CONFIG object does not contain a fields field', () => {
      const configBlock = out.match(/PERMISSION_LIST_CONFIG = \{([\s\S]*?)\} as const;/);
      expect(configBlock, 'list config object must be present').to.not.equal(null);
      expect(configBlock![1]).to.not.match(/\bfields\b/);
    });

    it('does not import fields from the graphql module', () => {
      const importBlock = out.match(/import \{([\s\S]*?)\} from '\.\/permission\.graphql';/);
      expect(importBlock, 'graphql import must be present').to.not.equal(null);
      expect(importBlock![1]).to.not.match(/\bfields\b/);
    });

    it('keeps queryPagination/paginationKey/queryGet/getKey/mutationDeleteObjectById', () => {
      expect(out).to.include('queryPagination: paginationQuery');
      expect(out).to.include("paginationKey: 'pagination'");
      expect(out).to.include('queryGet: getQuery');
      expect(out).to.include("getKey: 'objects'");
      expect(out).to.include('mutationDeleteObjectById: deleteByIdMutation');
    });
  });

  describe('detail-config.ts.eta', () => {
    const out = render(TEMPLATE_DETAIL_CONFIG, buildTemplateData(schema));

    it('PERMISSION_DETAIL_CONFIG object does not contain a fields field', () => {
      const configBlock = out.match(/PERMISSION_DETAIL_CONFIG = \{([\s\S]*?)\} as const;/);
      expect(configBlock, 'detail config object must be present').to.not.equal(null);
      expect(configBlock![1]).to.not.match(/\bfields\b/);
    });

    it('does not import fields from the graphql module', () => {
      const importBlock = out.match(/import \{([\s\S]*?)\} from '\.\/permission\.graphql';/);
      expect(importBlock, 'graphql import must be present').to.not.equal(null);
      expect(importBlock![1]).to.not.match(/\bfields\b/);
    });

    it('keeps queryObject/objectKey/mutationCreateObject/mutationUpdateObject', () => {
      expect(out).to.include('queryObject: findByIdQuery');
      expect(out).to.include("objectKey: 'object'");
      expect(out).to.include('mutationCreateObject: createMutation');
      expect(out).to.include('mutationUpdateObject: updateByIdMutation');
    });
  });
});
