/**
 * Backend codegen — recompute of `<field>_i18n_search_text` and
 * `translated_locales` in the generated create/update-by-id handlers
 * (add-i18n-embedded-codegen change, tasks.md group 4, design.md D4).
 *
 * For an `i18nStrategy: 'embedded'` aggregate with `isI18n: true` properties,
 * the generated create/update-by-id handlers SHALL recompute, before calling
 * the service, each i18n field's `<field>I18nSearchText` (the joined values
 * of its translated-value map) and a single `translatedLocales` (the union
 * of the locale keys across every i18n field of the row).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

const H_CREATE = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta`;
const H_UPDATE_BY_ID = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    schema,
  };
}

/** Two i18n fields (label, description) — embedded strategy. */
const EMBEDDED_I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamI18nRecomputeSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 255, name: 'label', nullable: true, type: 'varchar' },
    { isI18n: true, name: 'description', nullable: true, type: 'text' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'i18n-recompute-sample',
  moduleNames: 'i18n-recompute-samples',
};

/** Same fields, but table strategy — recompute must NOT be emitted (deferred change). */
const TABLE_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...EMBEDDED_I18N_SCHEMA,
  i18nStrategy: 'table',
};

/** No i18n fields at all — non-regression. */
const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamI18nRecomputePlainSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'i18n-recompute-plain-sample',
  moduleNames: 'i18n-recompute-plain-samples',
};

describe('backend codegen — i18n embedded recompute in create/update-by-id handlers', () => {
  describe('create handler — embedded strategy with i18n fields', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_CREATE, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('computes labelI18nSearchText from the labelI18n map', () => {
      expect(rendered).to.contain(
        "labelI18nSearchText: Object.values(payload.labelI18n ?? {}).join(' ').trim()",
      );
    });

    it('computes descriptionI18nSearchText from the descriptionI18n map', () => {
      expect(rendered).to.contain(
        "descriptionI18nSearchText: Object.values(payload.descriptionI18n ?? {}).join(' ').trim()",
      );
    });

    it('computes translatedLocales as the union of every i18n field\'s locale keys', () => {
      expect(rendered).to.contain('translatedLocales: [...new Set([');
      expect(rendered).to.contain('Object.keys(payload.labelI18n ?? {})');
      expect(rendered).to.contain('Object.keys(payload.descriptionI18n ?? {})');
    });

    it('recomputes BEFORE calling createService.main(...)', () => {
      const recomputeIdx = rendered.indexOf('labelI18nSearchText');
      const serviceCallIdx = rendered.indexOf('this.createService.main(');
      expect(recomputeIdx, 'labelI18nSearchText not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'createService.main(...) call not found').to.be.greaterThan(-1);
      expect(recomputeIdx).to.be.lessThan(serviceCallIdx);
    });

    it('passes the augmented payload (spread with the recomputed i18n fields) to createService.main(...)', () => {
      const serviceCallBlock = rendered.slice(
        rendered.indexOf('this.createService.main('),
        rendered.indexOf('this.createService.main(') + 200,
      );
      expect(serviceCallBlock).to.contain('...i18nRecompute');
    });
  });

  describe('update-by-id handler — embedded strategy with i18n fields', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPDATE_BY_ID, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('computes labelI18nSearchText and descriptionI18nSearchText', () => {
      expect(rendered).to.contain(
        "labelI18nSearchText: Object.values(payload.labelI18n ?? {}).join(' ').trim()",
      );
      expect(rendered).to.contain(
        "descriptionI18nSearchText: Object.values(payload.descriptionI18n ?? {}).join(' ').trim()",
      );
    });

    it('computes translatedLocales as the union of every i18n field\'s locale keys', () => {
      expect(rendered).to.contain('translatedLocales: [...new Set([');
      expect(rendered).to.contain('Object.keys(payload.labelI18n ?? {})');
      expect(rendered).to.contain('Object.keys(payload.descriptionI18n ?? {})');
    });

    it('recomputes BEFORE calling updateByIdService.main(...)', () => {
      const recomputeIdx = rendered.indexOf('labelI18nSearchText');
      const serviceCallIdx = rendered.indexOf('this.updateByIdService.main(');
      expect(recomputeIdx, 'labelI18nSearchText not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'updateByIdService.main(...) call not found').to.be.greaterThan(-1);
      expect(recomputeIdx).to.be.lessThan(serviceCallIdx);
    });

    it('spreads the recomputed i18n fields into the object sent to updateByIdService.main(...)', () => {
      const serviceCallBlock = rendered.slice(
        rendered.indexOf('this.updateByIdService.main('),
        rendered.indexOf('this.updateByIdService.main(') + 300,
      );
      expect(serviceCallBlock).to.contain('...i18nRecompute');
    });
  });

  describe('non-regression — no recompute emitted when there is nothing to recompute', () => {
    it('create handler: table strategy with i18n fields does NOT emit recompute (deferred change)', () => {
      const rendered = render(H_CREATE, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('i18nRecompute');
      expect(rendered).to.not.contain('I18nSearchText');
      expect(rendered).to.not.contain('translatedLocales');
    });

    it('update handler: table strategy with i18n fields does NOT emit recompute (deferred change)', () => {
      const rendered = render(H_UPDATE_BY_ID, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('i18nRecompute');
      expect(rendered).to.not.contain('I18nSearchText');
      expect(rendered).to.not.contain('translatedLocales');
    });

    it('create handler: embedded strategy with NO i18n fields does not emit recompute', () => {
      const rendered = render(H_CREATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('i18nRecompute');
      expect(rendered).to.contain('payload,');
    });

    it('update handler: embedded strategy with NO i18n fields does not emit recompute', () => {
      const rendered = render(H_UPDATE_BY_ID, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('i18nRecompute');
    });
  });
});
