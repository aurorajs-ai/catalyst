/**
 * Backend codegen — recompute of `<field>_i18n_search_text` and
 * `translated_locales` in the generated create/update-by-id handlers
 * (add-i18n-embedded-codegen change, tasks.md group 4, design.md D4;
 * evolved by emit-embedded-i18n-locale-validation, tasks.md group 2,
 * design.md D2).
 *
 * For an `i18nStrategy: 'embedded'` aggregate with `isI18n: true` properties,
 * the generated create/update-by-id handlers SHALL recompute, before calling
 * the service, each i18n field's `<field>I18nSearchText` (the joined values
 * of its translated-value map) and a single `translatedLocales` (the union
 * of the locale keys across every i18n field of the row).
 *
 * The pure compute (`Object.values(map).join(' ')` / `Object.keys(map)`) is
 * delegated to `CoreI18nEmbeddedService.computeSearchText` /
 * `.computeTranslatedLocales`, a framework service from `@aurorajs.dev/core-back`
 * injected as `this.i18nService` — converging the emitted handler with the
 * proven reference shape (`tools-custom-field-i18n.service.ts`) instead of
 * inlining `Object.values`/`Object.keys` expressions per field. The
 * orchestration (presence guards, the N-field union of `translatedLocales`)
 * stays at template level. update-by-id's raw i18n map itself is no longer
 * re-emitted by this recompute (atomic-update-payload-diff change) — its
 * `dataToUpdate` is computed with `Obj.diffAtomic`, which already carries a
 * changed map whole.
 */

import { expect } from 'chai';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import {
  buildEmbeddedOneFieldSchema,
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

/** Same fields, but table strategy — recompute must NOT be emitted (deferred change). */
const TABLE_I18N_SCHEMA = buildTableTwoFieldSchema();

/** No i18n fields at all — non-regression. */
const PLAIN_SCHEMA = buildPlainTwoFieldSchema();

describe('backend codegen — i18n embedded recompute in create/update-by-id handlers', () => {
  describe('create handler — embedded strategy with i18n fields', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_CREATE, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('computes labelI18nSearchText from the labelI18n map', () => {
      expect(rendered).to.contain(
        'labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n)',
      );
    });

    it('computes descriptionI18nSearchText from the descriptionI18n map', () => {
      expect(rendered).to.contain(
        'descriptionI18nSearchText: this.i18nService.computeSearchText(payload.descriptionI18n)',
      );
    });

    it('computes translatedLocales as the union of every i18n field\'s locale keys', () => {
      expect(rendered).to.contain('translatedLocales: [...new Set([');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.labelI18n)');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.descriptionI18n)');
    });

    it('with a single i18n field, builds the Set directly from the iterable (no useless inner array spread)', () => {
      // A single field has nothing to union, so the inner `[...computeTranslatedLocales(x)]`
      // array-wrap is unnecessary — `new Set(iterable)` already accepts it directly
      // (unicorn/no-useless-spread). The outer `[...new Set(...)]` stays: it converts the
      // deduplicated Set back into the array translatedLocales must be.
      const oneFieldRendered = render(H_CREATE, buildTemplateData(buildEmbeddedOneFieldSchema()));
      expect(oneFieldRendered).to.contain(
        'translatedLocales: [...new Set(this.i18nService.computeTranslatedLocales(payload.labelI18n))]',
      );
      expect(oneFieldRendered).to.not.contain('new Set([');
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

  describe('update-by-id handler — embedded strategy with i18n fields (atomic-update-payload-diff: Obj.diffAtomic emits the map whole, recompute only derives search text/locales)', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPDATE_BY_ID, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    // Historical regression (real data loss, reproduced live 2026-07-19):
    // `dataToUpdate = Obj.diff(payload, entity)` recursed into nested objects,
    // so for an embedded i18n map it returned ONLY the changed keys — and
    // that partial object then REPLACED the whole jsonb column on persist.
    // Fixed upstream (atomic-update-payload-diff change): `dataToUpdate` is
    // now computed with `Obj.diffAtomic`, which emits a changed map WHOLE, so
    // this recompute partial no longer needs to re-assert the raw map field —
    // it only computes the DERIVED columns (search text, translated locales),
    // gated on presence in the payload, same shape as update-many's guard.
    it('recomputes labelI18nSearchText/descriptionI18nSearchText under the presence guard, WITHOUT re-emitting the raw map (Obj.diffAtomic already carries it whole in dataToUpdate)', () => {
      expect(rendered).to.contain(
        '...(payload.labelI18n !== undefined ? { labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n) } : {})',
      );
      expect(rendered).to.contain(
        '...(payload.descriptionI18n !== undefined ? { descriptionI18nSearchText: this.i18nService.computeSearchText(payload.descriptionI18n) } : {})',
      );
      expect(rendered).to.not.contain('labelI18n: payload.labelI18n,');
      expect(rendered).to.not.contain('descriptionI18n: payload.descriptionI18n,');
    });

    it('does NOT compute from the fused entity state anymore (D8 option A, not option B)', () => {
      expect(rendered).to.not.contain('...payload }.labelI18n');
      expect(rendered).to.not.contain('...payload }.descriptionI18n');
    });

    it('computes the delta with Obj.diffAtomic, never Obj.diff (atomic-update-payload-diff)', () => {
      expect(rendered).to.contain('const dataToUpdate = Obj.diffAtomic(payload,');
      expect(rendered).to.not.contain('Obj.diff(payload,');
    });

    it('carries the HR-PERSISTENCE-001 marker so every generated handler names the rule', () => {
      expect(rendered).to.contain('HR-PERSISTENCE-001');
    });

    it('guards translatedLocales behind ALL i18n fields present (AND), same shape as update-many', () => {
      expect(rendered).to.contain(
        'payload.labelI18n !== undefined && payload.descriptionI18n !== undefined ? { translatedLocales: [...new Set([',
      );
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.labelI18n)');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.descriptionI18n)');
    });

    it('recomputes BEFORE calling updateByIdService.main(...)', () => {
      const recomputeIdx = rendered.indexOf('labelI18nSearchText');
      const serviceCallIdx = rendered.indexOf('this.updateByIdService.main(');
      expect(recomputeIdx, 'labelI18nSearchText not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'updateByIdService.main(...) call not found').to.be.greaterThan(-1);
      expect(recomputeIdx).to.be.lessThan(serviceCallIdx);
    });

    it('spreads i18nRecompute AFTER dataToUpdate, so the derived recompute columns win over the whole delta', () => {
      const serviceCallBlock = rendered.slice(
        rendered.indexOf('this.updateByIdService.main('),
        rendered.indexOf('this.updateByIdService.main(') + 300,
      );
      expect(serviceCallBlock).to.contain('...dataToUpdate');
      expect(serviceCallBlock).to.contain('...i18nRecompute');
      expect(serviceCallBlock.indexOf('...dataToUpdate')).to.be.lessThan(
        serviceCallBlock.indexOf('...i18nRecompute'),
      );
    });
  });

  describe('create vs update-by-id — create computes unconditionally, update-by-id gates on presence (create has no prior row, update-by-id does)', () => {
    it('create reads the BARE payload unconditionally (no prior row to preserve — non-regression)', () => {
      const rendered = render(H_CREATE, buildTemplateData(EMBEDDED_I18N_SCHEMA));
      expect(rendered).to.contain(
        'labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n)',
      );
    });

    it('update-by-id gates on presence, and does NOT re-emit the raw map (Obj.diffAtomic already carries it whole in dataToUpdate)', () => {
      const rendered = render(H_UPDATE_BY_ID, buildTemplateData(EMBEDDED_I18N_SCHEMA));
      expect(rendered).to.contain(
        '...(payload.labelI18n !== undefined ? { labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n) } : {})',
      );
      expect(rendered).to.not.contain('labelI18n: payload.labelI18n,');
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

  describe('create-many (batch create) handler — embedded strategy with i18n fields', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_CREATE_MANY, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('recomputes PER ELEMENT via payload.map(...), not once globally', () => {
      expect(rendered).to.contain('payload.map((item) => {');
    });

    it('computes labelI18nSearchText and descriptionI18nSearchText from each element (item), not from the outer payload array', () => {
      expect(rendered).to.contain(
        'labelI18nSearchText: this.i18nService.computeSearchText(item.labelI18n)',
      );
      expect(rendered).to.contain(
        'descriptionI18nSearchText: this.i18nService.computeSearchText(item.descriptionI18n)',
      );
    });

    it('computes translatedLocales as the union of the element\'s i18n field locale keys', () => {
      expect(rendered).to.contain('translatedLocales: [...new Set([');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(item.labelI18n)');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(item.descriptionI18n)');
    });

    it('returns the augmented element (spread with the recomputed i18n fields)', () => {
      expect(rendered).to.contain('return { ...item, ...i18nRecompute };');
    });

    it('passes the mapped (recomputed) array to createService.main(...)', () => {
      const mapIdx = rendered.indexOf('payload.map((item) => {');
      const serviceCallIdx = rendered.indexOf('this.createService.main(');
      expect(mapIdx, 'payload.map(...) not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'createService.main(...) call not found').to.be.greaterThan(-1);
      // the map(...) call must be the argument passed to createService.main(...)
      const serviceCallBlock = rendered.slice(serviceCallIdx, serviceCallIdx + 400);
      expect(serviceCallBlock).to.contain('payload.map((item) => {');
    });

    it('table strategy with i18n fields does NOT emit per-element recompute (deferred change)', () => {
      const renderedTable = render(H_CREATE_MANY, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(renderedTable).to.not.contain('i18nRecompute');
      expect(renderedTable).to.not.contain('I18nSearchText');
      expect(renderedTable).to.not.contain('translatedLocales');
      expect(renderedTable).to.not.contain('payload.map(');
    });

    it('embedded strategy with NO i18n fields does not emit recompute (plain array passed through)', () => {
      const renderedPlain = render(H_CREATE_MANY, buildTemplateData(PLAIN_SCHEMA));
      expect(renderedPlain).to.not.contain('i18nRecompute');
      expect(renderedPlain).to.not.contain('payload.map(');
      expect(renderedPlain).to.contain('payload,');
    });
  });

  describe('update-many (bulk update) handler — embedded strategy with i18n fields (guarded by presence, no single entity to fuse)', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPDATE_MANY, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    // design.md D8 nuance for bulk: there is no single fetched entity to fuse
    // against (the payload is applied to every row matched by the
    // constraint), so non-destructiveness comes from a RUNTIME presence
    // guard per i18n field instead of entity fusion — a field absent from
    // the payload is left OUT of `i18nRecompute` entirely (conditional
    // spread of `{}`), so the repository's SET clause never touches that
    // field's derived columns on any row.
    it('guards labelI18nSearchText behind `payload.labelI18n !== undefined` (per-field presence, not bare compute)', () => {
      expect(rendered).to.contain(
        '...(payload.labelI18n !== undefined ? { labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n) } : {})',
      );
    });

    it('guards descriptionI18nSearchText behind `payload.descriptionI18n !== undefined`', () => {
      expect(rendered).to.contain(
        '...(payload.descriptionI18n !== undefined ? { descriptionI18nSearchText: this.i18nService.computeSearchText(payload.descriptionI18n) } : {})',
      );
    });

    it('does NOT compute search_text unconditionally from bare payload (that would wipe rows whose update omits the field)', () => {
      expect(rendered).to.not.contain(
        '      labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n),\n',
      );
    });

    it('guards translatedLocales behind "ALL i18n fields present" (AND) so a partial bulk update leaves the shared column intact instead of dropping locales from an omitted field', () => {
      expect(rendered).to.contain(
        'payload.labelI18n !== undefined && payload.descriptionI18n !== undefined ? { translatedLocales: [...new Set([',
      );
      // AND, never OR — an OR guard would recompute the shared union from a
      // subset and silently drop locales that only exist in the omitted field.
      expect(rendered).to.not.contain('payload.labelI18n !== undefined || payload.descriptionI18n !== undefined');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.labelI18n)');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.descriptionI18n)');
    });

    it('recomputes BEFORE calling updateService.main(...)', () => {
      const recomputeIdx = rendered.indexOf('i18nRecompute');
      const serviceCallIdx = rendered.indexOf('this.updateService.main(');
      expect(recomputeIdx, 'i18nRecompute not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'updateService.main(...) call not found').to.be.greaterThan(-1);
      expect(recomputeIdx).to.be.lessThan(serviceCallIdx);
    });

    it('spreads the guarded recompute into the object sent to updateService.main(...)', () => {
      const serviceCallBlock = rendered.slice(
        rendered.indexOf('this.updateService.main('),
        rendered.indexOf('this.updateService.main(') + 200,
      );
      expect(serviceCallBlock).to.contain('...payload');
      expect(serviceCallBlock).to.contain('...i18nRecompute');
    });

    it('table strategy with i18n fields does NOT emit recompute (deferred change)', () => {
      const renderedTable = render(H_UPDATE_MANY, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(renderedTable).to.not.contain('i18nRecompute');
      expect(renderedTable).to.not.contain('I18nSearchText');
      expect(renderedTable).to.not.contain('translatedLocales');
    });

    it('embedded strategy with NO i18n fields does not emit recompute', () => {
      const renderedPlain = render(H_UPDATE_MANY, buildTemplateData(PLAIN_SCHEMA));
      expect(renderedPlain).to.not.contain('i18nRecompute');
    });
  });

  describe('upsert handler — embedded strategy with i18n fields', () => {
    let rendered: string;

    before(() => {
      rendered = render(H_UPSERT, buildTemplateData(EMBEDDED_I18N_SCHEMA));
    });

    it('computes labelI18nSearchText and descriptionI18nSearchText from the bare payload (no prior row to fuse — like create)', () => {
      expect(rendered).to.contain(
        'labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n)',
      );
      expect(rendered).to.contain(
        'descriptionI18nSearchText: this.i18nService.computeSearchText(payload.descriptionI18n)',
      );
    });

    it('computes translatedLocales as the union of every i18n field\'s locale keys', () => {
      expect(rendered).to.contain('translatedLocales: [...new Set([');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.labelI18n)');
      expect(rendered).to.contain('this.i18nService.computeTranslatedLocales(payload.descriptionI18n)');
    });

    it('recomputes BEFORE calling upsertService.main(...)', () => {
      const recomputeIdx = rendered.indexOf('labelI18nSearchText');
      const serviceCallIdx = rendered.indexOf('this.upsertService.main(');
      expect(recomputeIdx, 'labelI18nSearchText not found').to.be.greaterThan(-1);
      expect(serviceCallIdx, 'upsertService.main(...) call not found').to.be.greaterThan(-1);
      expect(recomputeIdx).to.be.lessThan(serviceCallIdx);
    });

    it('passes the augmented payload (spread with the recomputed i18n fields) to upsertService.main(...)', () => {
      const serviceCallBlock = rendered.slice(
        rendered.indexOf('this.upsertService.main('),
        rendered.indexOf('this.upsertService.main(') + 200,
      );
      expect(serviceCallBlock).to.contain('...i18nRecompute');
    });

    it('table strategy with i18n fields does NOT emit recompute (deferred change)', () => {
      const renderedTable = render(H_UPSERT, buildTemplateData(TABLE_I18N_SCHEMA));
      expect(renderedTable).to.not.contain('i18nRecompute');
      expect(renderedTable).to.not.contain('I18nSearchText');
      expect(renderedTable).to.not.contain('translatedLocales');
    });

    it('embedded strategy with NO i18n fields does not emit recompute', () => {
      const renderedPlain = render(H_UPSERT, buildTemplateData(PLAIN_SCHEMA));
      expect(renderedPlain).to.not.contain('i18nRecompute');
    });
  });
});
