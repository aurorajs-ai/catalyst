/**
 * TDD guard — internal service payload types for readonly properties
 * (non-editable-field-codegen, design.md D5/D6/D7, tasks.md §3).
 *
 * Two things under test:
 *   1. `backend/@app/__module_name__/application/__bounded_context_name__-__module_name__.payload-types.ts.eta`
 *      emits one type per write SHAPE (create/upsert, update-by-id, bulk
 *      update/update-and-increment), each the public input intersected with
 *      the readonly properties as optional members — ONLY when the
 *      aggregate declares at least one `readonly: true` property.
 *   2. The five write-service templates type their `payload` parameter with
 *      the internal Payload type when it exists, and keep the public Input
 *      type unchanged otherwise (design.md D8 — handlers/resolvers/
 *      controllers are untouched, only services change).
 */

import { expect } from 'chai';
import path from 'node:path';

import type { Property } from '../../../src/generator/domain/model.ts';

import { getReadonlyPayloadTypesExcludedFiles } from '../../../src/generator/domain/readonly-payload-types.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const APP_MODULE_DIR = path.join(getTemplatesDir(), 'backend', '@app', '__module_name__');

const TEMPLATE_PAYLOAD_TYPES = path.join(
  APP_MODULE_DIR,
  'application',
  '__bounded_context_name__-__module_name__.payload-types.ts.eta',
);
const TEMPLATE_CREATE = path.join(
  APP_MODULE_DIR,
  'application',
  'create',
  '__bounded_context_name__-create-__module_name__.service.ts.eta',
);
const TEMPLATE_CREATE_BATCH = path.join(
  APP_MODULE_DIR,
  'application',
  'create',
  '__bounded_context_name__-create-__module_names__.service.ts.eta',
);
const TEMPLATE_UPSERT = path.join(
  APP_MODULE_DIR,
  'application',
  'upsert',
  '__bounded_context_name__-upsert-__module_name__.service.ts.eta',
);
const TEMPLATE_UPDATE_BY_ID = path.join(
  APP_MODULE_DIR,
  'application',
  'update',
  '__bounded_context_name__-update-__module_name__-by-id.service.ts.eta',
);
const TEMPLATE_UPDATE_BULK = path.join(
  APP_MODULE_DIR,
  'application',
  'update',
  '__bounded_context_name__-update-__module_names__.service.ts.eta',
);
const TEMPLATE_UPDATE_AND_INCREMENT = path.join(
  APP_MODULE_DIR,
  'application',
  'update',
  '__bounded_context_name__-update-and-increment-__module_names__.service.ts.eta',
);

const READONLY_SCHEMA_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { length: 120, name: 'name', nullable: false, type: 'varchar' },
  {
    enumOptions: ['PENDING', 'DONE'],
    name: 'status',
    nullable: false,
    readOnly: true,
    type: 'enum',
  },
  { length: 36, name: 'code', nullable: true, readOnly: true, type: 'varchar' },
];

const READONLY_SCHEMA = {
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: READONLY_SCHEMA_PROPERTIES,
  boundedContextName: 'production-planning',
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

const PLAIN_SCHEMA_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
];

const PLAIN_SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: PLAIN_SCHEMA_PROPERTIES,
  boundedContextName: 'iam',
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('backend codegen — internal service payload types (non-editable-field-codegen)', () => {
  describe('__bounded_context_name__-__module_name__.payload-types.ts.eta', () => {
    it('emits the three payload types, each the public input intersected with the readonly fields as optional', () => {
      const out = render(TEMPLATE_PAYLOAD_TYPES, { schema: READONLY_SCHEMA });

      expect(out).to.include(
        'export type ProductionPlanningCreateProductionOrderHeaderPayload = ProductionPlanningCreateProductionOrderHeaderInput & {',
      );
      expect(out).to.include(
        'export type ProductionPlanningUpdateProductionOrderHeaderByIdPayload = ProductionPlanningUpdateProductionOrderHeaderByIdInput & {',
      );
      expect(out).to.include(
        'export type ProductionPlanningUpdateProductionOrderHeadersPayload = ProductionPlanningUpdateProductionOrderHeadersInput & {',
      );
      // enum readonly field types with the SDL-derived enum symbol (design.md D6)
      expect(out).to.include('status?: ProductionPlanningProductionOrderHeaderStatusEnum;');
      // non-enum readonly field types as its DTO scalar
      expect(out).to.include('code?: string;');
    });

    it('imports the three public input types from @api/graphql', () => {
      const out = render(TEMPLATE_PAYLOAD_TYPES, { schema: READONLY_SCHEMA });

      expect(out).to.match(/import \{[^}]*ProductionPlanningCreateProductionOrderHeaderInput[^}]*\} from '@api\/graphql\.js';/);
      expect(out).to.match(/import \{[^}]*ProductionPlanningUpdateProductionOrderHeaderByIdInput[^}]*\} from '@api\/graphql\.js';/);
      expect(out).to.match(/import \{[^}]*ProductionPlanningUpdateProductionOrderHeadersInput[^}]*\} from '@api\/graphql\.js';/);
    });
  });

  describe('write services type their payload with the internal Payload type when readonly properties exist', () => {
    it('create service: payload: ProductionPlanningCreateProductionOrderHeaderPayload', () => {
      const out = render(TEMPLATE_CREATE, { schema: READONLY_SCHEMA });

      expect(out).to.include('payload: ProductionPlanningCreateProductionOrderHeaderPayload,');
      expect(out).to.not.include('payload: ProductionPlanningCreateProductionOrderHeaderInput,');
    });

    it('create-batch (bulk) service: payload: ...Payload[]', () => {
      const out = render(TEMPLATE_CREATE_BATCH, { schema: READONLY_SCHEMA });

      expect(out).to.include('payload: ProductionPlanningCreateProductionOrderHeaderPayload[],');
    });

    it('upsert service: payload: ...Payload (design.md D5 — shares the create SHAPE with the create service)', () => {
      const out = render(TEMPLATE_UPSERT, { schema: READONLY_SCHEMA });

      expect(out).to.include('payload: ProductionPlanningCreateProductionOrderHeaderPayload,');
      expect(out).to.not.include('payload: ProductionPlanningCreateProductionOrderHeaderInput,');
    });

    it('update-by-id service: payload: ...UpdateProductionOrderHeaderByIdPayload', () => {
      const out = render(TEMPLATE_UPDATE_BY_ID, { schema: READONLY_SCHEMA });

      expect(out).to.include('payload: ProductionPlanningUpdateProductionOrderHeaderByIdPayload,');
      expect(out).to.not.include('payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput,');
    });

    it('bulk-update service: payload: ...UpdateProductionOrderHeadersPayload', () => {
      const out = render(TEMPLATE_UPDATE_BULK, { schema: READONLY_SCHEMA });

      expect(out).to.include('payload: ProductionPlanningUpdateProductionOrderHeadersPayload,');
    });

    it('update-and-increment service: payload: ...UpdateProductionOrderHeadersPayload', () => {
      const out = render(TEMPLATE_UPDATE_AND_INCREMENT, { schema: READONLY_SCHEMA });

      expect(out).to.include('payload: ProductionPlanningUpdateProductionOrderHeadersPayload,');
    });
  });

  describe('an aggregate without readonly properties is completely unaffected', () => {
    it('the FILE itself is excluded at the file-tree level — never reaches the template (design.md D5)', () => {
      // The real non-emission mechanism is `excludedFiles` (wired in
      // back.handler.ts, mirroring getI18nTableExcludedFiles /
      // getCustomFieldValueExcludedFiles) — the template is never invoked
      // for a module with no readonly property. Rendering it directly here
      // (as this describe block's other tests do, for pure unit coverage)
      // would still produce syntactically valid but EMPTY intersections;
      // the actual "no file at all" contract lives in the domain helper.
      expect(getReadonlyPayloadTypesExcludedFiles(PLAIN_SCHEMA)).to.deep.equal([
        'iam-tag.payload-types.ts',
      ]);
    });

    it('create service keeps typing its payload with the public Input', () => {
      const out = render(TEMPLATE_CREATE, { schema: PLAIN_SCHEMA });

      expect(out).to.include('payload: IamCreateTagInput,');
      expect(out).to.not.include('Payload');
    });

    it('upsert service keeps typing its payload with the public Input', () => {
      const out = render(TEMPLATE_UPSERT, { schema: PLAIN_SCHEMA });

      expect(out).to.include('payload: IamCreateTagInput,');
      expect(out).to.not.include('Payload');
    });

    it('update-by-id service keeps typing its payload with the public Input', () => {
      const out = render(TEMPLATE_UPDATE_BY_ID, { schema: PLAIN_SCHEMA });

      expect(out).to.include('payload: IamUpdateTagByIdInput,');
      expect(out).to.not.include('Payload');
    });

    it('create-batch (bulk) service keeps typing its payload with the public Input[]', () => {
      const out = render(TEMPLATE_CREATE_BATCH, { schema: PLAIN_SCHEMA });

      expect(out).to.include('payload: IamCreateTagInput[],');
      expect(out).to.not.include('Payload');
    });

    it('bulk-update service keeps typing its payload with the public Input', () => {
      const out = render(TEMPLATE_UPDATE_BULK, { schema: PLAIN_SCHEMA });

      expect(out).to.include('payload: IamUpdateTagsInput,');
      expect(out).to.not.include('Payload');
    });

    it('update-and-increment service keeps typing its payload with the public Input', () => {
      const out = render(TEMPLATE_UPDATE_AND_INCREMENT, { schema: PLAIN_SCHEMA });

      expect(out).to.include('payload: IamUpdateTagsInput,');
      expect(out).to.not.include('Payload');
    });
  });
});
