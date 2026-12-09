/**
 * TDD guard — the write contracts (GraphQL SDL inputs + REST DTOs) are
 * ASYMMETRIC for a `createOnly: true` property (add-create-only-property-
 * semantics): present in the create input/DTO, absent from both update
 * inputs/DTOs. Mirrors the existing `readonly-*.test.ts` pattern: render the
 * real `.eta` templates against an inline schema object, no fixture files on
 * disk.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATE_GRAPHQL =
  'backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta';
const TEMPLATE_CREATE_DTO =
  'backend/@api/__module_name__/dto/__bounded_context_name__-create-__module_name__.dto.ts.eta';
const TEMPLATE_UPDATE_BY_ID_DTO =
  'backend/@api/__module_name__/dto/__bounded_context_name__-update-__module_name__-by-id.dto.ts.eta';
const TEMPLATE_UPDATE_MANY_DTO =
  'backend/@api/__module_name__/dto/__bounded_context_name__-update-__module_names__.dto.ts.eta';

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
  };
}

const CREATE_ONLY_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { length: 120, name: 'name', nullable: false, type: 'varchar' },
  { createOnly: true, length: 36, name: 'code', nullable: false, type: 'varchar' },
];

const CREATE_ONLY_SCHEMA: ModuleDefinitionSchema = {
  additionalApis: [],
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: CREATE_ONLY_PROPERTIES,
  boundedContextName: 'production-planning',
  excludedFiles: [],
  excludedOperations: ['upsert'],
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

const NO_FLAG_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { length: 120, name: 'name', nullable: false, type: 'varchar' },
];

const NO_FLAG_SCHEMA: ModuleDefinitionSchema = {
  ...CREATE_ONLY_SCHEMA,
  aggregateProperties: NO_FLAG_PROPERTIES,
  excludedOperations: [],
};

// Differential baseline for the REST-DTO assertions below: the SAME `code`
// property, WITHOUT `createOnly`, so the negative assertions on
// CREATE_ONLY_SCHEMA have something to differ from. Without this, "code" is
// absent from every control fixture and a negative assertion can never fail
// for the right reason (it would pass even if the generator stopped
// filtering createOnly properties at all).
const CODE_NO_FLAG_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { length: 120, name: 'name', nullable: false, type: 'varchar' },
  { length: 36, name: 'code', nullable: false, type: 'varchar' },
];

const CODE_NO_FLAG_SCHEMA: ModuleDefinitionSchema = {
  ...CREATE_ONLY_SCHEMA,
  aggregateProperties: CODE_NO_FLAG_PROPERTIES,
  excludedOperations: [],
};

/**
 * Scopes an assertion to one DTO class's member list — never the whole file
 * (which also carries the `@source blueprint/...` header, where `code` appears
 * as a substring of the file path for every fixture, flag or not).
 */
function extractDtoBody(rendered: string, className: string): string {
  const match = rendered.match(new RegExp(`class ${className}\\s*\\{([\\s\\S]*)\\}\\s*$`));
  if (!match) {
    throw new Error(`DTO class "${className}" not found in rendered output`);
  }

  return match[1];
}

describe('backend codegen — createOnly write-contract asymmetry (add-create-only-property-semantics)', () => {
  describe('GraphQL SDL', () => {
    let sdl: string;

    before(() => {
      sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(CREATE_ONLY_SCHEMA));
    });

    it('declares the createOnly field in the create input', () => {
      const match = sdl.match(/input ProductionPlanningCreateProductionOrderHeaderInput\s*\{([\s\S]*?)\}/);
      expect(match, 'create input must be present').to.not.be.null;
      expect(match![1]).to.match(/\n {2}code: GraphQLString!\n/);
    });

    it('omits the createOnly field from the update-by-id input', () => {
      const match = sdl.match(/input ProductionPlanningUpdateProductionOrderHeaderByIdInput\s*\{([\s\S]*?)\}/);
      expect(match, 'update-by-id input must be present').to.not.be.null;
      expect(match![1]).to.not.include('code:');
    });

    it('omits the createOnly field from the bulk update input', () => {
      const match = sdl.match(/input ProductionPlanningUpdateProductionOrderHeadersInput\s*\{([\s\S]*?)\}/);
      expect(match, 'bulk update input must be present').to.not.be.null;
      expect(match![1]).to.not.include('code:');
    });
  });

  describe('REST DTOs', () => {
    it('declares the createOnly field in the create DTO', () => {
      const out = render(TEMPLATE_CREATE_DTO, buildTemplateData(CREATE_ONLY_SCHEMA));
      const body = extractDtoBody(out, 'ProductionPlanningCreateProductionOrderHeaderDto');
      expect(body).to.match(/\bcode\??\s*:\s*string;/);
    });

    it('omits the createOnly field from the update-by-id DTO', () => {
      const out = render(TEMPLATE_UPDATE_BY_ID_DTO, buildTemplateData(CREATE_ONLY_SCHEMA));
      const body = extractDtoBody(out, 'ProductionPlanningUpdateProductionOrderHeaderByIdDto');
      expect(body).to.not.match(/\bcode\b/);
    });

    it('omits the createOnly field from the bulk update DTO', () => {
      const out = render(TEMPLATE_UPDATE_MANY_DTO, buildTemplateData(CREATE_ONLY_SCHEMA));
      const body = extractDtoBody(out, 'ProductionPlanningUpdateProductionOrderHeadersDto');
      expect(body).to.not.match(/\bcode\b/);
    });

    it('baseline: WITHOUT the createOnly flag, the same "code" property DOES appear in both update DTOs', () => {
      const updateByIdOut = render(TEMPLATE_UPDATE_BY_ID_DTO, buildTemplateData(CODE_NO_FLAG_SCHEMA));
      const updateManyOut = render(TEMPLATE_UPDATE_MANY_DTO, buildTemplateData(CODE_NO_FLAG_SCHEMA));

      const updateByIdBody = extractDtoBody(updateByIdOut, 'ProductionPlanningUpdateProductionOrderHeaderByIdDto');
      const updateManyBody = extractDtoBody(updateManyOut, 'ProductionPlanningUpdateProductionOrderHeadersDto');

      expect(updateByIdBody).to.match(/\bcode\??\s*:\s*string;/);
      expect(updateManyBody).to.match(/\bcode\??\s*:\s*string;/);
    });
  });

  describe('an aggregate without the flag emits unchanged contracts', () => {
    it('the ordinary property appears in every one of the six artifacts', () => {
      const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(NO_FLAG_SCHEMA));
      const createDto = render(TEMPLATE_CREATE_DTO, buildTemplateData(NO_FLAG_SCHEMA));
      const updateByIdDto = render(TEMPLATE_UPDATE_BY_ID_DTO, buildTemplateData(NO_FLAG_SCHEMA));
      const updateManyDto = render(TEMPLATE_UPDATE_MANY_DTO, buildTemplateData(NO_FLAG_SCHEMA));

      const createInputMatch = sdl.match(/input ProductionPlanningCreateProductionOrderHeaderInput\s*\{([\s\S]*?)\}/);
      const updateByIdInputMatch = sdl.match(/input ProductionPlanningUpdateProductionOrderHeaderByIdInput\s*\{([\s\S]*?)\}/);
      const updateManyInputMatch = sdl.match(/input ProductionPlanningUpdateProductionOrderHeadersInput\s*\{([\s\S]*?)\}/);

      expect(createInputMatch![1]).to.include('name:');
      expect(updateByIdInputMatch![1]).to.include('name:');
      expect(updateManyInputMatch![1]).to.include('name:');
      // Scoped to each DTO's own member list (extractDtoBody), never a
      // substring check against the WHOLE rendered file — the file's own
      // `@source blueprint/production-planning/production-order-header.module.yaml`
      // header and generated class names already contain "name" as a
      // substring (moduleName, aggregateName, "ProductionOrderHeader" has no
      // "name" but other fixtures could), which would make the assertion
      // pass even if the generator stopped emitting the property at all.
      expect(extractDtoBody(createDto, 'ProductionPlanningCreateProductionOrderHeaderDto')).to.match(/\bname\??\s*:\s*string;/);
      expect(extractDtoBody(updateByIdDto, 'ProductionPlanningUpdateProductionOrderHeaderByIdDto')).to.match(/\bname\??\s*:\s*string;/);
      expect(extractDtoBody(updateManyDto, 'ProductionPlanningUpdateProductionOrderHeadersDto')).to.match(/\bname\??\s*:\s*string;/);
    });
  });

  describe('a readOnly property stays excluded from every write contract, unchanged by this capability', () => {
    const READONLY_SCHEMA: ModuleDefinitionSchema = {
      ...CREATE_ONLY_SCHEMA,
      aggregateProperties: [
        ...CREATE_ONLY_PROPERTIES,
        { length: 8, name: 'status', nullable: false, readOnly: true, type: 'varchar' },
      ],
    };

    it('the readOnly property is absent from the create input too', () => {
      const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(READONLY_SCHEMA));
      const match = sdl.match(/input ProductionPlanningCreateProductionOrderHeaderInput\s*\{([\s\S]*?)\}/);
      expect(match![1]).to.not.include('status:');
    });

    // Previously this describe block asserted ONLY the GraphQL create input
    // (one of six write-contract artifacts) — a readOnly regression in the
    // update-by-id input, the bulk update input, or any of the three REST
    // DTOs would have passed unnoticed. Cover the remaining five here.
    it('the readOnly property is absent from the update-by-id GraphQL input', () => {
      const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(READONLY_SCHEMA));
      const match = sdl.match(/input ProductionPlanningUpdateProductionOrderHeaderByIdInput\s*\{([\s\S]*?)\}/);
      expect(match, 'update-by-id input must be present').to.not.be.null;
      expect(match![1]).to.not.include('status:');
    });

    it('the readOnly property is absent from the bulk update GraphQL input', () => {
      const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(READONLY_SCHEMA));
      const match = sdl.match(/input ProductionPlanningUpdateProductionOrderHeadersInput\s*\{([\s\S]*?)\}/);
      expect(match, 'bulk update input must be present').to.not.be.null;
      expect(match![1]).to.not.include('status:');
    });

    it('the readOnly property is absent from the create REST DTO', () => {
      const out = render(TEMPLATE_CREATE_DTO, buildTemplateData(READONLY_SCHEMA));
      const body = extractDtoBody(out, 'ProductionPlanningCreateProductionOrderHeaderDto');
      expect(body).to.not.match(/\bstatus\b/);
    });

    it('the readOnly property is absent from the update-by-id REST DTO', () => {
      const out = render(TEMPLATE_UPDATE_BY_ID_DTO, buildTemplateData(READONLY_SCHEMA));
      const body = extractDtoBody(out, 'ProductionPlanningUpdateProductionOrderHeaderByIdDto');
      expect(body).to.not.match(/\bstatus\b/);
    });

    it('the readOnly property is absent from the bulk update REST DTO', () => {
      const out = render(TEMPLATE_UPDATE_MANY_DTO, buildTemplateData(READONLY_SCHEMA));
      const body = extractDtoBody(out, 'ProductionPlanningUpdateProductionOrderHeadersDto');
      expect(body).to.not.match(/\bstatus\b/);
    });
  });
});
