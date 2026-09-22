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

      if (label === 'table i18n') {
        // The create handler is ALSO the add-translation entry point for the
        // table i18n strategy (the create SERVICE reuses the existing base
        // row when payload.id already exists). buildWritePlan must validate
        // with the RESULTING-state semantics ('update' + parentId) in that
        // case — 'create' mode ignores persisted values and would reject a
        // translation that sends no customFieldValues even though every
        // required value is already on the row.
        it("checks for an existing base row and builds the write plan in 'update' mode (parentId) when it exists, 'create' mode when it does not — BEFORE the transaction opens", () => {
          expect(rendered).to.contain('this.findByIdService.main(');
          expect(rendered).to.contain("buildWritePlan(customFieldValues, 'update', payload.id)");
          expect(rendered).to.contain("buildWritePlan(customFieldValues, 'create')");

          const findIndex = rendered.indexOf('this.findByIdService.main(');
          const planIndex = rendered.lastIndexOf('buildWritePlan(');
          const txIndex = rendered.indexOf('this.db.transaction(');
          expect(findIndex).to.be.lessThan(planIndex);
          expect(planIndex).to.be.lessThan(txIndex);
        });
      }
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

      // A missing/out-of-scope id must 404 — not surface as a 400 from
      // buildWritePlan's required-value check, which runs regardless of
      // whether the row exists.
      it('checks existence (findByIdService.main + NotFoundException) BEFORE buildWritePlan, exactly once', () => {
        const findIndex = rendered.indexOf('this.findByIdService.main(');
        const notFoundIndex = rendered.indexOf('throw new NotFoundException(');
        const planIndex = rendered.indexOf('buildWritePlan(');
        expect(findIndex, 'expected a findByIdService.main call').to.be.greaterThan(-1);
        expect(notFoundIndex, 'expected a NotFoundException throw').to.be.greaterThan(-1);
        expect(findIndex).to.be.lessThan(planIndex);
        expect(notFoundIndex).to.be.lessThan(planIndex);

        const notFoundCalls = rendered.match(/throw new NotFoundException\(/g) ?? [];
        expect(notFoundCalls, 'existence check must not be duplicated').to.have.lengthOf(1);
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
