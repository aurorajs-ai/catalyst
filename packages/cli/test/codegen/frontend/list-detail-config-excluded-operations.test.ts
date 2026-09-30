/**
 * static-graphql-documents (R1 follow-up, user-approved full gating): the raw
 * `graphql.ts.eta` mutation gate (`isOperationExcluded`) is useless if the
 * sibling `list-config.ts.eta` / `detail-config.ts.eta` still unconditionally
 * import and re-export the now-absent `createMutation` / `updateByIdMutation`
 * / `deleteByIdMutation`. This file locks the config-layer half of the gate.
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

function schemaWithExclusions(
  excludedOperations: NonNullable<ModuleDefinitionSchema['excludedOperations']>,
): ModuleDefinitionSchema {
  return {
    aggregateName: 'OAuthAccessToken',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'oAuth',
    excludedOperations,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'accessToken',
    moduleNames: 'accessTokens',
  };
}

describe('frontend codegen — list-config/detail-config respect excludedOperations', () => {
  describe('detail-config.ts.eta', () => {
    it('create excluded: no mutationCreateObject property, no createMutation import; keeps mutationUpdateObject', () => {
      const out = render(TEMPLATE_DETAIL_CONFIG, buildTemplateData(schemaWithExclusions(['create'])));
      expect(out).to.not.include('mutationCreateObject');
      expect(out).to.not.include('createMutation');
      expect(out).to.include('mutationUpdateObject: updateByIdMutation');
    });

    it('updateById excluded: no mutationUpdateObject property, no updateByIdMutation import; keeps mutationCreateObject', () => {
      const out = render(TEMPLATE_DETAIL_CONFIG, buildTemplateData(schemaWithExclusions(['updateById'])));
      expect(out).to.not.include('mutationUpdateObject');
      expect(out).to.not.include('updateByIdMutation');
      expect(out).to.include('mutationCreateObject: createMutation');
    });

    // add-excluded-operation-layers: the mutation object belongs to the `ui` layer.
    it('create excluded from [api, ui]: no mutationCreateObject property, no createMutation import; keeps mutationUpdateObject', () => {
      const out = render(
        TEMPLATE_DETAIL_CONFIG,
        buildTemplateData(schemaWithExclusions([{ layers: ['api', 'ui'], operation: 'create' }])),
      );
      expect(out).to.not.include('mutationCreateObject');
      expect(out).to.not.include('createMutation');
      expect(out).to.include('mutationUpdateObject: updateByIdMutation');
    });

    it('create excluded from [api] only: mutationCreateObject and its import are still emitted', () => {
      const out = render(
        TEMPLATE_DETAIL_CONFIG,
        buildTemplateData(schemaWithExclusions([{ layers: ['api'], operation: 'create' }])),
      );
      expect(out).to.include('mutationCreateObject: createMutation');
    });

    it('neither excluded: both properties present (baseline, no regression)', () => {
      const out = render(TEMPLATE_DETAIL_CONFIG, buildTemplateData(schemaWithExclusions([])));
      expect(out).to.include('mutationCreateObject: createMutation');
      expect(out).to.include('mutationUpdateObject: updateByIdMutation');
    });

    it('both excluded: neither property present; findByIdQuery import survives alone', () => {
      const out = render(
        TEMPLATE_DETAIL_CONFIG,
        buildTemplateData(schemaWithExclusions(['create', 'updateById'])),
      );
      expect(out).to.not.include('mutationCreateObject');
      expect(out).to.not.include('mutationUpdateObject');
      expect(out).to.include("import { findByIdQuery } from './access-token.graphql'");
    });
  });

  describe('list-config.ts.eta', () => {
    it('deleteById excluded: no mutationDeleteObjectById property, no deleteByIdMutation import', () => {
      const out = render(TEMPLATE_LIST_CONFIG, buildTemplateData(schemaWithExclusions(['deleteById'])));
      expect(out).to.not.include('mutationDeleteObjectById');
      expect(out).to.not.include('deleteByIdMutation');
      expect(out).to.include('queryPagination: paginationQuery');
      expect(out).to.include('queryGet: getQuery');
    });

    it('not excluded: mutationDeleteObjectById present (baseline, no regression)', () => {
      const out = render(TEMPLATE_LIST_CONFIG, buildTemplateData(schemaWithExclusions([])));
      expect(out).to.include('mutationDeleteObjectById: deleteByIdMutation');
    });
  });
});
