/**
 * Backend codegen — create/update-by-id handler write path for
 * `hasCustomFields: true` modules (complete-custom-fields-capability change,
 * group 1, task 1.6; design.md D1).
 *
 * `customFieldValues` is taken off the payload before the parent service
 * runs, validation (the value service's `buildWritePlan`) happens BEFORE any
 * transaction opens, and `tx` travels via `repositoryOptions.transaction` to
 * both the parent service and the value writes. This holds across all three
 * i18n branches (none, embedded, table).
 */

import { expect } from 'chai';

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
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;

const CREATE_HANDLER = `${APP}/application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta`;
const UPDATE_HANDLER = `${APP}/application/update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`;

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

const NO_I18N_SCHEMA: ModuleDefinitionSchema = {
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

const EMBEDDED_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...NO_I18N_SCHEMA,
  aggregateProperties: [
    ...NO_I18N_SCHEMA.aggregateProperties,
    { isI18n: true, maxLength: 255, name: 'label', nullable: false, type: 'varchar' },
  ],
  i18nStrategy: 'embedded',
};

const TABLE_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...NO_I18N_SCHEMA,
  aggregateProperties: [
    ...NO_I18N_SCHEMA.aggregateProperties,
    { isI18n: true, maxLength: 255, name: 'label', nullable: false, type: 'varchar' },
  ],
  i18nStrategy: 'table',
};

const NOT_OPTED_SCHEMA: ModuleDefinitionSchema = {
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

describe('backend codegen — create/update-by-id handler write path (hasCustomFields: true)', () => {
  for (const [label, schema] of [
    ['no i18n', NO_I18N_SCHEMA],
    ['embedded i18n', EMBEDDED_I18N_SCHEMA],
    ['table i18n', TABLE_I18N_SCHEMA],
  ] as const) {
    describe(`create handler — ${label}`, () => {
      const rendered = render(CREATE_HANDLER, buildTemplateData(schema));

      it('takes customFieldValues off the payload before the parent service runs', () => {
        expect(rendered).to.match(/const \{ customFieldValues, \.\.\.basePayload \} = payload;/);
      });

      it('builds the write plan BEFORE the transaction opens', () => {
        const planIndex = rendered.indexOf('buildWritePlan(');
        const txIndex = rendered.indexOf('this.db.transaction(');
        expect(planIndex).to.be.greaterThan(-1);
        expect(txIndex).to.be.greaterThan(-1);
        expect(planIndex).to.be.lessThan(txIndex);
        expect(rendered).to.contain("buildWritePlan(customFieldValues, 'create')");
      });

      it('threads tx through repositoryOptions.transaction to both the parent service and the value writes', () => {
        expect(rendered).to.contain('repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx }');
        expect(rendered).to.contain('applyWritePlan(');
        const txBlock = rendered.slice(
          rendered.indexOf('this.db.transaction('),
          rendered.indexOf('this.db.transaction(') + rendered.slice(rendered.indexOf('this.db.transaction(')).indexOf('});') + 3,
        );
        expect(txBlock).to.contain('applyWritePlan(');
      });
    });

    describe(`update-by-id handler — ${label}`, () => {
      const rendered = render(UPDATE_HANDLER, buildTemplateData(schema));

      it('takes customFieldValues off the payload before the parent service runs', () => {
        expect(rendered).to.match(/const \{ customFieldValues, \.\.\.basePayload \} = payload;/);
      });

      it("builds the write plan in 'update' mode, scoped to the parent id, BEFORE the transaction opens", () => {
        const planIndex = rendered.indexOf('buildWritePlan(');
        const txIndex = rendered.indexOf('this.db.transaction(');
        expect(planIndex).to.be.greaterThan(-1);
        expect(txIndex).to.be.greaterThan(-1);
        expect(planIndex).to.be.lessThan(txIndex);
        expect(rendered).to.contain("buildWritePlan(customFieldValues, 'update', payload.id)");
      });

      it('threads tx through repositoryOptions.transaction to both the parent service and the value writes', () => {
        expect(rendered).to.contain('repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx }');
        expect(rendered).to.contain('applyWritePlan(');
      });
    });
  }

  describe('a module without hasCustomFields', () => {
    it('does not touch the create handler body', () => {
      const rendered = render(CREATE_HANDLER, buildTemplateData(NOT_OPTED_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('buildWritePlan');
      expect(rendered).to.not.contain('this.db.transaction(');
    });

    it('does not touch the update-by-id handler body', () => {
      const rendered = render(UPDATE_HANDLER, buildTemplateData(NOT_OPTED_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('buildWritePlan');
      expect(rendered).to.not.contain('this.db.transaction(');
    });
  });
});
