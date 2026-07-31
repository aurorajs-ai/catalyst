/**
 * Backend codegen — active-locale validation in the generated embedded-i18n
 * write handlers (emit-embedded-i18n-locale-validation change, tasks.md
 * group 3, design.md D3).
 *
 * For an `i18nStrategy: 'embedded'` aggregate with `isI18n: true` properties,
 * every generated write handler that accepts the i18n map (create,
 * create-many, update-by-id, update-many, upsert) SHALL inject
 * `CoreI18nEmbeddedService` (from `@aurorajs.dev/core-back`) and call
 * `assertActiveLocales(map, fieldName)` on each i18n field BEFORE any
 * persistence, per the archetype rules:
 *
 * - create / upsert: validate the bare payload map, per field, unconditionally.
 * - create-many: validate ONCE per field over the union of every element's
 *   map, before the per-element recompute loop.
 * - update-by-id / update-many: validate a field ONLY when it is present in
 *   the payload (explicit `undefined` = absent), under the SAME guard that
 *   already gates the recompute.
 *
 * An aggregate with no `isI18n` properties emits neither the service
 * injection nor any `assertActiveLocales` call.
 */

import { expect } from 'chai';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import {
  buildEmbeddedTwoFieldSchema,
  buildPlainTwoFieldSchema,
  buildTableTwoFieldSchema,
  buildI18nHandlerTemplateData as buildTemplateData,
} from './__fixtures__/i18n-embedded-two-field.fixture.js';

const TEMPLATES_DIR = getTemplatesDir();

const H_CREATE = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta`;
const H_UPDATE_BY_ID = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`;
const H_CREATE_MANY = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_names__.handler.ts.eta`;
const H_UPDATE_MANY = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/update/__bounded_context_name__-update-__module_names__.handler.ts.eta`;
const H_UPSERT = `${TEMPLATES_DIR}/backend/@app/__module_name__/application/upsert/__bounded_context_name__-upsert-__module_name__.handler.ts.eta`;

/** Two i18n fields (label, description) — embedded strategy. */
const EMBEDDED_I18N_SCHEMA = buildEmbeddedTwoFieldSchema();

/** Single i18n field — table strategy (validation must NOT be emitted). */
const TABLE_I18N_SCHEMA = buildTableTwoFieldSchema();

/** No i18n fields at all — non-regression. */
const PLAIN_SCHEMA = buildPlainTwoFieldSchema();

describe('backend codegen — active-locale validation in embedded i18n write handlers', () => {
  describe('create handler — embedded strategy with i18n fields', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_CREATE, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('imports CoreI18nEmbeddedService from @aurorajs.dev/core-back', () => {
      expect(rendered).to.match(/import\s*{[^}]*CoreI18nEmbeddedService[^}]*}\s*from\s*'@aurorajs\.dev\/core-back'/);
    });

    it('injects the service as a constructor dependency', () => {
      expect(rendered).to.contain('private readonly i18nService: CoreI18nEmbeddedService,');
    });

    it('validates each i18n field against the active-locale list, naming the field', () => {
      expect(rendered).to.contain("await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');");
      expect(rendered).to.contain(
        "await this.i18nService.assertActiveLocales(payload.descriptionI18n, 'descriptionI18n');",
      );
    });

    it('validates BEFORE calling createService.main(...)', () => {
      const validateIdx = rendered.indexOf('assertActiveLocales(payload.labelI18n');
      const serviceCallIdx = rendered.indexOf('this.createService.main(');
      expect(validateIdx, 'assertActiveLocales(...) not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'createService.main(...) call not found').to.be.greaterThan(-1);
      expect(validateIdx).to.be.lessThan(serviceCallIdx);
    });
  });

  describe('create-many (batch create) handler — validates ONCE per field over the union of every element', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_CREATE_MANY, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('imports CoreI18nEmbeddedService and injects it', () => {
      expect(rendered).to.match(/import\s*{[^}]*CoreI18nEmbeddedService[^}]*}\s*from\s*'@aurorajs\.dev\/core-back'/);
      expect(rendered).to.contain('private readonly i18nService: CoreI18nEmbeddedService,');
    });

    it('validates the UNION of every element map via reduce, not per element', () => {
      expect(rendered).to.contain(
        "payload.reduce((acc, item) => Object.assign(acc, item.labelI18n ?? {}), {}),\n      'labelI18n',",
      );
      expect(rendered).to.contain(
        "payload.reduce((acc, item) => Object.assign(acc, item.descriptionI18n ?? {}), {}),\n      'descriptionI18n',",
      );
    });

    // fresh-context review finding #2: `Object.assign({}, ...payload.map(...))` spreads
    // ONE argument per array element into Object.assign — engines cap the number of
    // spread arguments (~64k, engine-dependent), so a large batch create-many would throw
    // a RangeError ("too many arguments") BEFORE the locale validation even runs. `reduce`
    // has no such ceiling — it folds the union with a single accumulator, one item at a time.
    it('does NOT use the spread-into-Object.assign form (RangeError risk on huge batches)', () => {
      expect(rendered).to.not.contain('Object.assign({}, ...payload.map(');
    });

    it('validates BEFORE the per-element recompute map(...)', () => {
      const validateIdx = rendered.indexOf('assertActiveLocales(');
      const mapIdx = rendered.indexOf('payload.map((item) => {');
      expect(validateIdx, 'assertActiveLocales(...) not found').to.be.greaterThan(-1);
      expect(mapIdx, 'payload.map(...) not found').to.be.greaterThan(-1);
      expect(validateIdx).to.be.lessThan(mapIdx);
    });

    it('validates only ONE time per field (not once per element — no re-fetch of the active-language list per item)', () => {
      const occurrences = rendered.match(/assertActiveLocales\(/g) ?? [];
      expect(occurrences).to.have.lengthOf(2);
    });
  });

  describe('update-by-id handler — validates a field ONLY under the presence guard that gates its recompute', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPDATE_BY_ID, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('imports CoreI18nEmbeddedService and injects it', () => {
      expect(rendered).to.match(/import\s*{[^}]*CoreI18nEmbeddedService[^}]*}\s*from\s*'@aurorajs\.dev\/core-back'/);
      expect(rendered).to.contain('private readonly i18nService: CoreI18nEmbeddedService,');
    });

    it('guards the validation call behind `payload.<field> !== undefined`, same condition as the recompute guard', () => {
      expect(rendered).to.contain('if (payload.labelI18n !== undefined) {');
      expect(rendered).to.contain("await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');");
      expect(rendered).to.contain('if (payload.descriptionI18n !== undefined) {');
      expect(rendered).to.contain(
        "await this.i18nService.assertActiveLocales(payload.descriptionI18n, 'descriptionI18n');",
      );
    });

    it('validates BEFORE calling updateByIdService.main(...)', () => {
      const validateIdx = rendered.indexOf('assertActiveLocales(');
      const serviceCallIdx = rendered.indexOf('this.updateByIdService.main(');
      expect(validateIdx, 'assertActiveLocales(...) not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'updateByIdService.main(...) call not found').to.be.greaterThan(-1);
      expect(validateIdx).to.be.lessThan(serviceCallIdx);
    });

    it('recomputes labelI18nSearchText under the same presence guard (atomic-update-payload-diff: the raw map is no longer re-emitted here — Obj.diffAtomic already carries it whole in dataToUpdate)', () => {
      expect(rendered).to.contain(
        '...(payload.labelI18n !== undefined ? { labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n) } : {})',
      );
      expect(rendered).to.not.contain('labelI18n: payload.labelI18n,');
    });
  });

  describe('update-many (bulk update) handler — same presence guard as update-by-id, no single entity to fuse', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPDATE_MANY, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('imports CoreI18nEmbeddedService and injects it', () => {
      expect(rendered).to.match(/import\s*{[^}]*CoreI18nEmbeddedService[^}]*}\s*from\s*'@aurorajs\.dev\/core-back'/);
      expect(rendered).to.contain('private readonly i18nService: CoreI18nEmbeddedService,');
    });

    it('guards the validation call behind `payload.<field> !== undefined`', () => {
      expect(rendered).to.contain('if (payload.labelI18n !== undefined) {');
      expect(rendered).to.contain("await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');");
      expect(rendered).to.contain('if (payload.descriptionI18n !== undefined) {');
      expect(rendered).to.contain(
        "await this.i18nService.assertActiveLocales(payload.descriptionI18n, 'descriptionI18n');",
      );
    });

    it('validates BEFORE calling updateService.main(...)', () => {
      const validateIdx = rendered.indexOf('assertActiveLocales(');
      const serviceCallIdx = rendered.indexOf('this.updateService.main(');
      expect(validateIdx, 'assertActiveLocales(...) not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'updateService.main(...) call not found').to.be.greaterThan(-1);
      expect(validateIdx).to.be.lessThan(serviceCallIdx);
    });
  });

  describe('upsert handler — validates the bare payload, per field, unconditionally (like create)', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPSERT, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('imports CoreI18nEmbeddedService and injects it', () => {
      expect(rendered).to.match(/import\s*{[^}]*CoreI18nEmbeddedService[^}]*}\s*from\s*'@aurorajs\.dev\/core-back'/);
      expect(rendered).to.contain('private readonly i18nService: CoreI18nEmbeddedService,');
    });

    it('validates each i18n field against the active-locale list, naming the field', () => {
      expect(rendered).to.contain("await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');");
      expect(rendered).to.contain(
        "await this.i18nService.assertActiveLocales(payload.descriptionI18n, 'descriptionI18n');",
      );
    });

    it('validates BEFORE calling upsertService.main(...)', () => {
      const validateIdx = rendered.indexOf('assertActiveLocales(');
      const serviceCallIdx = rendered.indexOf('this.upsertService.main(');
      expect(validateIdx, 'assertActiveLocales(...) not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'upsertService.main(...) call not found').to.be.greaterThan(-1);
      expect(validateIdx).to.be.lessThan(serviceCallIdx);
    });
  });

  describe('non-regression — table strategy never emits the embedded validation', () => {
    it('create handler: table strategy does not inject the service or validate', () => {
      const rendered = render(H_CREATE, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
    });

    it('create-many handler: table strategy does not inject the service or validate', () => {
      const rendered = render(H_CREATE_MANY, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
    });

    it('update-by-id handler: table strategy does not inject the service or validate', () => {
      const rendered = render(H_UPDATE_BY_ID, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
    });

    it('update-many handler: table strategy does not inject the service or validate', () => {
      const rendered = render(H_UPDATE_MANY, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
    });

    it('upsert handler: table strategy does not inject the service or validate', () => {
      const rendered = render(H_UPSERT, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
    });
  });

  describe('non-regression — an aggregate with NO i18n fields emits no validation anywhere', () => {
    it('create handler', () => {
      const rendered = render(H_CREATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
      expect(rendered).to.not.contain('i18nService');
    });

    it('create-many handler', () => {
      const rendered = render(H_CREATE_MANY, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
      expect(rendered).to.not.contain('i18nService');
    });

    it('update-by-id handler', () => {
      const rendered = render(H_UPDATE_BY_ID, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
      expect(rendered).to.not.contain('i18nService');
    });

    it('update-many handler', () => {
      const rendered = render(H_UPDATE_MANY, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
      expect(rendered).to.not.contain('i18nService');
    });

    it('upsert handler', () => {
      const rendered = render(H_UPSERT, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CoreI18nEmbeddedService');
      expect(rendered).to.not.contain('assertActiveLocales');
      expect(rendered).to.not.contain('i18nService');
    });
  });
});
