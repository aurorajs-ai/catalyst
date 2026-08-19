import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import {
  getCreatePayloadTypeName,
  getReadonlyPayloadFields,
  getReadonlyPayloadFieldType,
  getReadonlyPayloadTypesExcludedFiles,
  getReadonlyProperties,
  getUpdateByIdPayloadTypeName,
  getUpdatePayloadTypeName,
  hasReadonlyProperties,
} from '../../../src/generator/domain/readonly-payload-types.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

function makeSchema(properties: Property[]): ModuleDefinitionSchema {
  return {
    aggregateName: 'ProductionPlanningProductionOrderHeader',
    aggregateProperties: properties,
    boundedContextName: 'production-planning',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'production-order-header',
    moduleNames: 'production-order-headers',
  } as ModuleDefinitionSchema;
}

const STATUS_ENUM = makeProperty({
  enumOptions: ['PENDING', 'DONE'],
  name: 'status',
  nullable: false,
  readonly: true,
  type: 'enum',
});

const CODE_VARCHAR = makeProperty({
  length: 36,
  name: 'code',
  nullable: true,
  readonly: true,
  type: 'varchar',
});

const NAME_VARCHAR = makeProperty({ name: 'name', nullable: false, type: 'varchar' });

// `relationship` is the canonical many-to-many shape (PROPERTY_TYPE.RELATIONSHIP,
// config.ts) — DTO_TYPES has no 'relationship' key, so getDtoType would throw
// `TypeError: DTO_TYPES[property.type] is not a function` if this ever reached
// getReadonlyPayloadFieldType. There is no validated use case for a readonly
// many-to-many (its payload shape would be `<singular>Ids: string[]`, not a
// scalar), so it is filtered out of the readonly intersection entirely.
const APPLICATIONS_RELATIONSHIP = makeProperty({
  name: 'applications',
  readonly: true,
  relationship: {
    aggregateName: 'IamApplication',
    avoidConstraint: false,
    field: 'application',
    modulePath: 'iam/application',
    type: 'many-to-many',
  },
  type: 'relationship',
});

describe('readonly-payload-types', () => {
  describe('getReadonlyProperties / hasReadonlyProperties', () => {
    it('returns only the readonly properties, in declaration order', () => {
      const result = getReadonlyProperties([NAME_VARCHAR, STATUS_ENUM, CODE_VARCHAR]);
      expect(result.map((p) => p.name)).to.deep.equal(['status', 'code']);
    });

    it('hasReadonlyProperties is false for an aggregate with no readonly property', () => {
      expect(hasReadonlyProperties([NAME_VARCHAR])).to.be.false;
    });

    it('hasReadonlyProperties is true when at least one property declares the flag', () => {
      expect(hasReadonlyProperties([NAME_VARCHAR, STATUS_ENUM])).to.be.true;
    });

    it('excludes a readonly relationship-typed property (canonical many-to-many shape) — no validated use case, would crash getDtoType', () => {
      const result = getReadonlyProperties([NAME_VARCHAR, STATUS_ENUM, APPLICATIONS_RELATIONSHIP]);
      expect(result.map((p) => p.name)).to.deep.equal(['status']);
    });

    it('hasReadonlyProperties is false when the ONLY readonly property is relationship-typed', () => {
      expect(hasReadonlyProperties([NAME_VARCHAR, APPLICATIONS_RELATIONSHIP])).to.be.false;
    });
  });

  describe('getReadonlyPayloadFieldType', () => {
    it('types an enum readonly property as the SDL-derived enum symbol (design.md D6)', () => {
      const schema = makeSchema([STATUS_ENUM]);
      expect(getReadonlyPayloadFieldType(STATUS_ENUM, schema)).to.equal(
        'ProductionPlanningProductionOrderHeaderStatusEnum',
      );
    });

    it('types a varchar readonly property as string (reuses getDtoType)', () => {
      const schema = makeSchema([CODE_VARCHAR]);
      expect(getReadonlyPayloadFieldType(CODE_VARCHAR, schema)).to.equal('string');
    });
  });

  describe('getReadonlyPayloadFields', () => {
    it('maps every readonly property to its {name, type} pair', () => {
      const schema = makeSchema([NAME_VARCHAR, STATUS_ENUM, CODE_VARCHAR]);
      expect(getReadonlyPayloadFields(schema)).to.deep.equal([
        { name: 'status', type: 'ProductionPlanningProductionOrderHeaderStatusEnum' },
        { name: 'code', type: 'string' },
      ]);
    });

    it('returns an empty array for an aggregate with no readonly property', () => {
      const schema = makeSchema([NAME_VARCHAR]);
      expect(getReadonlyPayloadFields(schema)).to.deep.equal([]);
    });

    it('does not crash and excludes a readonly relationship-typed property from the intersection', () => {
      const schema = makeSchema([NAME_VARCHAR, STATUS_ENUM, APPLICATIONS_RELATIONSHIP]);
      expect(() => getReadonlyPayloadFields(schema)).to.not.throw();
      expect(getReadonlyPayloadFields(schema)).to.deep.equal([
        { name: 'status', type: 'ProductionPlanningProductionOrderHeaderStatusEnum' },
      ]);
    });
  });

  describe('payload type name builders (design.md D5 — one type per input SHAPE)', () => {
    const schema = makeSchema([STATUS_ENUM]);

    it('getCreatePayloadTypeName — shared by create and upsert', () => {
      expect(getCreatePayloadTypeName(schema)).to.equal(
        'ProductionPlanningCreateProductionOrderHeaderPayload',
      );
    });

    it('getUpdateByIdPayloadTypeName', () => {
      expect(getUpdateByIdPayloadTypeName(schema)).to.equal(
        'ProductionPlanningUpdateProductionOrderHeaderByIdPayload',
      );
    });

    it('getUpdatePayloadTypeName — plural, shared by bulk-update and update-and-increment', () => {
      expect(getUpdatePayloadTypeName(schema)).to.equal(
        'ProductionPlanningUpdateProductionOrderHeadersPayload',
      );
    });
  });

  describe('getReadonlyPayloadTypesExcludedFiles', () => {
    it('excludes the payload-types file for an aggregate with no readonly property', () => {
      const schema = makeSchema([NAME_VARCHAR]);
      expect(getReadonlyPayloadTypesExcludedFiles(schema)).to.deep.equal([
        'production-planning-production-order-header.payload-types.ts',
      ]);
    });

    it('excludes nothing for an aggregate that DOES declare a readonly property', () => {
      const schema = makeSchema([STATUS_ENUM]);
      expect(getReadonlyPayloadTypesExcludedFiles(schema)).to.deep.equal([]);
    });
  });
});
