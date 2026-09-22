/**
 * Backend codegen — createBatch resolver/controller must wire Content-Language
 * for a table-i18n module (T-163 follow-up B).
 *
 * The single-item create resolver/controller already compute `isI18nTable`
 * and, when true, add `@ContentLanguage() contentLanguage?: string` to the
 * `main(...)` signature and `meta: { contentLanguage }` to the handler
 * dispatch call — the batch (createBatch) handler
 * (`__bounded_context_name__-create-__module_names__.handler.ts.eta`) reads
 * `handlerMeta?.meta?.contentLanguage` the exact same way for a table-i18n
 * module (see its `resolve the operation language from the Content-Language
 * header` comment) and throws a 400 when it is missing. The batch
 * RESOLVER/CONTROLLER templates never computed `isI18nTable` at all, so the
 * header was silently dropped and createBatch was unconditionally broken for
 * any table-i18n module — discovered by the fixture e2e suite
 * (complete-custom-fields-capability, T-163).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

const R_CREATE_BULK = `${TEMPLATES_DIR}/backend/@api/__module_name__/resolvers/__bounded_context_name__-create-__module_names__.resolver.ts.eta`;
const C_CREATE_BULK = `${TEMPLATES_DIR}/backend/@api/__module_name__/controllers/__bounded_context_name__-create-__module_names__.controller.ts.eta`;

const TABLE_I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamI18nBatchSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'table',
  moduleName: 'i18n-batch-sample',
  moduleNames: 'i18n-batch-samples',
};

const NON_I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'tag',
  moduleNames: 'tags',
};

/** Mirrors `buildOptions`'s `templateData` shape — the real pipeline always
 * carries `i18nStrategy`/`isI18n` alongside `schema` (see
 * `i18n-contract-by-strategy.test.ts`). */
function buildTemplateData(schema: ModuleDefinitionSchema) {
  return {
    i18nStrategy: schema.i18nStrategy,
    isI18n: hasI18nProperties(schema.aggregateProperties),
    schema,
  };
}

describe('backend codegen — createBatch Content-Language wiring for a table-i18n module (T-163 fix B)', () => {
  describe('resolver', () => {
    it('imports ContentLanguage and emits @ContentLanguage() + meta: { contentLanguage } for a table-i18n module', () => {
      const rendered = render(R_CREATE_BULK, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.contain('ContentLanguage');
      expect(rendered).to.match(/@ContentLanguage\(\)\s*contentLanguage\?:\s*string/);
      expect(rendered).to.match(/meta:\s*\{\s*contentLanguage\s*\}/);
    });

    it('does NOT emit ContentLanguage wiring for a non-i18n module', () => {
      const rendered = render(R_CREATE_BULK, buildTemplateData(NON_I18N_SCHEMA));
      expect(rendered).to.not.contain('ContentLanguage');
      expect(rendered).to.not.contain('contentLanguage');
    });
  });

  describe('controller', () => {
    it('imports ContentLanguage and emits @ContentLanguage() + meta: { contentLanguage } for a table-i18n module', () => {
      const rendered = render(C_CREATE_BULK, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.contain('ContentLanguage');
      expect(rendered).to.match(/@ContentLanguage\(\)\s*contentLanguage\?:\s*string/);
      expect(rendered).to.match(/meta:\s*\{\s*contentLanguage\s*\}/);
    });

    it('does NOT emit ContentLanguage wiring for a non-i18n module', () => {
      const rendered = render(C_CREATE_BULK, buildTemplateData(NON_I18N_SCHEMA));
      expect(rendered).to.not.contain('ContentLanguage');
      expect(rendered).to.not.contain('contentLanguage');
    });
  });
});
