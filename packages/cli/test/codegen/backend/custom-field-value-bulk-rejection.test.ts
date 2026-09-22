/**
 * Backend codegen — createBatch/upsert reject custom-field values for
 * `hasCustomFields: true` modules (complete-custom-fields-capability change,
 * group 1, task 1.7; design.md D4).
 *
 * Bulk operations share the input types that now carry `customFieldValues`,
 * but they never persist them. Any item with a non-empty `customFieldValues`
 * is rejected with a 400; an empty/absent one is stripped so the parent
 * service never sees it. No required check runs (the programmatic write path
 * is out of scope, T-164).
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

const CREATE_BATCH_HANDLER = `${APP}/application/create/__bounded_context_name__-create-__module_names__.handler.ts.eta`;
const UPSERT_HANDLER = `${APP}/application/upsert/__bounded_context_name__-upsert-__module_name__.handler.ts.eta`;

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

describe('backend codegen — createBatch/upsert reject custom-field values (hasCustomFields: true)', () => {
  describe('createBatch handler', () => {
    it('rejects with 400 any item carrying a non-empty customFieldValues', () => {
      const rendered = render(CREATE_BATCH_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.contain('BadRequestException');
      expect(rendered).to.match(/customFieldValues.*length > 0/s);
      expect(rendered).to.match(/tools\.error\.customFieldValueBulkNotAllowed/);
    });

    // Found writing the fixture e2e (T-163, group 5) — same root cause and fix as the
    // custom-field-value SERVICE template: `@nestjs/apollo` only attaches
    // `extensions.originalError` (and a real 400 `code`) when
    // `exception.getResponse().statusCode` is set. Without it this throw was silently
    // masked to a generic 500 over GraphQL.
    it('includes statusCode: 400 in the BadRequestException payload', () => {
      const rendered = render(CREATE_BATCH_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const [, body] =
        rendered.match(/throw new BadRequestException\(\{([\s\S]*?)\n\s*\}\);/) ?? [];
      expect(body).to.match(/statusCode:\s*400/);
    });

    it('strips an empty or absent customFieldValues before the parent service runs, no required check', () => {
      const rendered = render(CREATE_BATCH_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/\{ customFieldValues, \.\.\.item \}/);
      expect(rendered).to.not.contain('buildWritePlan');
      expect(rendered).to.not.contain('listRequiredDefinitions');
    });

    it('does not touch a module without hasCustomFields', () => {
      const rendered = render(CREATE_BATCH_HANDLER, buildTemplateData(NOT_OPTED_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('customFieldValueBulkNotAllowed');
    });
  });

  describe('upsert handler', () => {
    it('rejects with 400 a non-empty customFieldValues', () => {
      const rendered = render(UPSERT_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.contain('BadRequestException');
      expect(rendered).to.match(/customFieldValues.*length > 0/s);
      expect(rendered).to.match(/tools\.error\.customFieldValueBulkNotAllowed/);
    });

    // Found writing the fixture e2e (T-163, group 5) — see the identical note on the
    // createBatch handler test above.
    it('includes statusCode: 400 in the BadRequestException payload', () => {
      const rendered = render(UPSERT_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const [, body] =
        rendered.match(/throw new BadRequestException\(\{([\s\S]*?)\n\s*\}\);/) ?? [];
      expect(body).to.match(/statusCode:\s*400/);
    });

    it('strips an empty or absent customFieldValues before the parent service runs, no required check', () => {
      const rendered = render(UPSERT_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/const \{ customFieldValues, \.\.\.basePayload \} = payload;/);
      expect(rendered).to.not.contain('buildWritePlan');
      expect(rendered).to.not.contain('listRequiredDefinitions');
    });

    it('does not touch a module without hasCustomFields', () => {
      const rendered = render(UPSERT_HANDLER, buildTemplateData(NOT_OPTED_SCHEMA));
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('customFieldValueBulkNotAllowed');
    });

    // Found implementing the fixture bounded context (T-163, group 4):
    // `nest build` failed because `basePayload` (the update-by-id input
    // shape, minus `customFieldValues` — every field but `id` optional) was
    // passed straight to `upsertService.main`, typed with the CREATE input
    // (required fields). This is NOT specific to hasCustomFields: the
    // currently-committed `partner-replica`/`sap-integration` generated
    // handlers (no hasCustomFields) already bridge this exact structural gap
    // with `payload as <Bc>Create<Module>Input` — but the template on disk
    // has since lost that cast for the plain `payload` branch too. No real
    // `cliter/` module keeps `upsert` enabled AND has been regenerated since,
    // so nothing caught the drift until now.
    it('casts basePayload to the CREATE input type before calling the upsert service', () => {
      const rendered = render(UPSERT_HANDLER, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/basePayload as IamCreateCustomFieldsSampleInput/);
    });
  });

  describe('upsert handler casts payload to the CREATE input type (any module, not just hasCustomFields)', () => {
    const PLAIN_UPSERT_SCHEMA: ModuleDefinitionSchema = {
      aggregateName: 'PartnerPartnerReplica',
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
      ],
      boundedContextName: 'partner',
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'partner-replica',
      moduleNames: 'partner-replicas',
    };

    it('casts payload to the CREATE input type, matching the committed partner-replica/sap-integration pattern', () => {
      const rendered = render(UPSERT_HANDLER, buildTemplateData(PLAIN_UPSERT_SCHEMA));
      expect(rendered).to.match(/payload as PartnerCreatePartnerReplicaInput/);
    });
  });
});
