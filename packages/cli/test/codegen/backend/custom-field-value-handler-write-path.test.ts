/**
 * Backend codegen — create/update-by-id handler write path for
 * `hasCustomFields: true` modules (complete-custom-fields-capability change,
 * group 1, task 1.6; design.md D1).
 *
 * `customFieldValues` is taken off the payload before the parent service
 * runs, and the values are validated and written by ONE call to the value
 * service's `save`, INSIDE the transaction, after the parent row: the persisted
 * rows the required check reads and every value write share the parent's `tx`,
 * and any rejection rolls the parent back. This holds across all three i18n
 * branches (none, embedded, table).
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

/** The source of the `this.db.transaction(...)` callback, up to its closing `});`. */
function transactionBlock(rendered: string): string {
  const start = rendered.indexOf('this.db.transaction(');
  expect(start, 'expected a this.db.transaction call').to.be.greaterThan(-1);
  return rendered.slice(start, start + rendered.slice(start).indexOf('\n    });') + 8);
}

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

      it('saves the values INSIDE the transaction, after the parent row, on the same tx', () => {
        const txBlock = transactionBlock(rendered);
        const parentIndex = txBlock.indexOf('this.createService.main(');
        const saveIndex = txBlock.indexOf('this.customFieldValueService.save(');
        expect(parentIndex).to.be.greaterThan(-1);
        expect(saveIndex).to.be.greaterThan(parentIndex);
        expect(txBlock).to.match(
          /this\.customFieldValueService\.save\(\s*payload\.id,\s*customFieldValues,\s*[^,]+,\s*\{ transaction: tx \},?\s*\)/,
        );
      });

      it('threads tx through repositoryOptions.transaction to the parent service', () => {
        expect(rendered).to.contain('repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx }');
      });

      it('validates nowhere outside the value service — no write plan built before the transaction', () => {
        expect(rendered).to.not.contain('buildWritePlan');
        expect(rendered).to.not.contain('applyWritePlan');
        expect(rendered.match(/this\.customFieldValueService\./g) ?? []).to.have.lengthOf(1);
      });

      if (label === 'table i18n') {
        // The create handler is ALSO the add-translation entry point for the table i18n strategy
        // (the create SERVICE reuses the existing base row when payload.id already exists). The
        // values must then be checked against the RESULTING state ('update' mode) — 'create' mode
        // ignores what is already persisted and would reject a translation that sends no
        // customFieldValues even though every required value is already on the row.
        it("picks 'update' mode when the base row already exists and 'create' otherwise, probing BEFORE the transaction", () => {
          expect(rendered).to.match(
            /const customFieldValueMode = \w+ExistingBase \? 'update' : 'create';/,
          );
          expect(rendered.indexOf('this.findByIdService.main(')).to.be.lessThan(
            rendered.indexOf('this.db.transaction('),
          );
          expect(transactionBlock(rendered)).to.match(
            /save\(\s*payload\.id,\s*customFieldValues,\s*customFieldValueMode,/,
          );
        });
      } else {
        it("saves in 'create' mode", () => {
          expect(transactionBlock(rendered)).to.match(
            /save\(\s*payload\.id,\s*customFieldValues,\s*'create',/,
          );
        });
      }
    });

    describe(`update-by-id handler — ${label}`, () => {
      const rendered = render(UPDATE_HANDLER, buildTemplateData(schema));

      it('takes customFieldValues off the payload before the parent service runs', () => {
        expect(rendered).to.match(/const \{ customFieldValues, \.\.\.basePayload \} = payload;/);
      });

      it("saves the values in 'update' mode INSIDE the transaction, after the parent row, on the same tx", () => {
        const txBlock = transactionBlock(rendered);
        const parentIndex = txBlock.indexOf('this.updateByIdService.main(');
        const saveIndex = txBlock.indexOf('this.customFieldValueService.save(');
        expect(parentIndex).to.be.greaterThan(-1);
        expect(saveIndex).to.be.greaterThan(parentIndex);
        expect(txBlock).to.match(
          /this\.customFieldValueService\.save\(\s*payload\.id,\s*customFieldValues,\s*'update',\s*\{ transaction: tx \},?\s*\)/,
        );
      });

      it('threads tx through repositoryOptions.transaction to the parent service', () => {
        expect(rendered).to.contain('repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx }');
      });

      it('validates nowhere outside the value service', () => {
        expect(rendered).to.not.contain('buildWritePlan');
        expect(rendered).to.not.contain('applyWritePlan');
      });

      // A missing/out-of-scope id must 404 — not surface as a 400 from the value store's
      // required-value check, which runs regardless of whether the row exists.
      it('checks existence (findByIdService.main + NotFoundException) BEFORE the transaction, exactly once', () => {
        const findIndex = rendered.indexOf('this.findByIdService.main(');
        const notFoundIndex = rendered.indexOf('throw new NotFoundException(');
        const txIndex = rendered.indexOf('this.db.transaction(');
        expect(findIndex, 'expected a findByIdService.main call').to.be.greaterThan(-1);
        expect(notFoundIndex, 'expected a NotFoundException throw').to.be.greaterThan(-1);
        expect(findIndex).to.be.lessThan(txIndex);
        expect(notFoundIndex).to.be.lessThan(txIndex);

        const notFoundCalls = rendered.match(/throw new NotFoundException\(/g) ?? [];
        expect(notFoundCalls, 'existence check must not be duplicated').to.have.lengthOf(1);
      });
    });
  }

  describe('a module without hasCustomFields', () => {
    it('does not touch the create handler body', () => {
      const rendered = render(CREATE_HANDLER, buildTemplateData(NOT_OPTED_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('customFieldValueService');
      expect(rendered).to.not.contain('this.db.transaction(');
    });

    it('does not touch the update-by-id handler body', () => {
      const rendered = render(UPDATE_HANDLER, buildTemplateData(NOT_OPTED_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('customFieldValueService');
      expect(rendered).to.not.contain('this.db.transaction(');
    });
  });
});
