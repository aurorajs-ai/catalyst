import { expect } from 'chai';

import type {
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

import {
  getPivotFrontendExcludedFiles,
  getPivotFrontendKeptFiles,
  isPivotAggregate,
} from '../../../src/generator/domain/pivot.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

function makeSchema(properties: Property[] = []): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamTest',
    aggregateProperties: properties,
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'test',
    moduleNames: 'tests',
  };
}

describe("pivot domain helpers", () => {
  describe('isPivotAggregate', () => {
    it('returns false for empty properties', () => {
      expect(isPivotAggregate(makeSchema([]))).to.equal(false);
    });

    it('returns true for two many-to-one FKs plus system properties', () => {
      const schema = makeSchema([
        makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'rowId', type: 'varchar' }),
        makeProperty({
          name: 'permissionId',
          relationship: {
            aggregateName: 'IamPermission',
            avoidConstraint: false,
            field: 'permission',
            modulePath: 'iam/permission',
            type: 'many-to-one',
          },
          type: 'id',
        }),
        makeProperty({
          name: 'roleId',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: 'role',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        }),
        makeProperty({ name: 'createdAt', type: 'timestamp' }),
        makeProperty({ name: 'updatedAt', type: 'timestamp' }),
        makeProperty({ name: 'deletedAt', nullable: true, type: 'timestamp' }),
      ]);

      expect(isPivotAggregate(schema)).to.equal(true);
    });

    it('returns false for aggregate with name + FK + m2m (parent of pivots, not a pivot)', () => {
      const schema = makeSchema([
        makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'name', type: 'varchar' }),
        makeProperty({ name: 'isMaster', type: 'boolean' }),
        makeProperty({
          name: 'permissions',
          relationship: {
            aggregateName: 'IamPermission',
            avoidConstraint: false,
            field: 'permissions',
            modulePath: 'iam/permission',
            type: 'many-to-many',
          },
          type: 'relationship',
        }),
      ]);

      expect(isPivotAggregate(schema)).to.equal(false);
    });

    it('returns false for aggregate with only system properties', () => {
      const schema = makeSchema([
        makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'rowId', type: 'varchar' }),
        makeProperty({ name: 'createdAt', type: 'timestamp' }),
        makeProperty({ name: 'updatedAt', type: 'timestamp' }),
      ]);

      expect(isPivotAggregate(schema)).to.equal(false);
    });

    it('returns false when one property is many-to-many (m2m means parent, not pivot)', () => {
      const schema = makeSchema([
        makeProperty({
          name: 'roleId',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: 'role',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        }),
        makeProperty({
          name: 'permissions',
          relationship: {
            aggregateName: 'IamPermission',
            avoidConstraint: false,
            field: 'permissions',
            modulePath: 'iam/permission',
            type: 'many-to-many',
          },
          type: 'relationship',
        }),
      ]);

      expect(isPivotAggregate(schema)).to.equal(false);
    });

    it('returns true for a single many-to-one FK (degenerate but valid pivot)', () => {
      const schema = makeSchema([
        makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
        makeProperty({
          name: 'roleId',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: 'role',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        }),
      ]);

      expect(isPivotAggregate(schema)).to.equal(true);
    });

    it('returns false for aggregate with non-relationship property among FKs', () => {
      const schema = makeSchema([
        makeProperty({
          name: 'permissionId',
          relationship: {
            aggregateName: 'IamPermission',
            avoidConstraint: false,
            field: 'permission',
            modulePath: 'iam/permission',
            type: 'many-to-one',
          },
          type: 'id',
        }),
        makeProperty({
          name: 'roleId',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: 'role',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        }),
        makeProperty({ name: 'assignedAt', nullable: true, type: 'timestamp' }),
      ]);

      expect(isPivotAggregate(schema)).to.equal(false);
    });
  });

  describe('getPivotFrontendExcludedFiles', () => {
    it('returns 10 paths', () => {
      expect(getPivotFrontendExcludedFiles('permission-role')).to.have.lengthOf(10);
    });

    it('paths are prefixed with the kebab-case module name', () => {
      const paths = getPivotFrontendExcludedFiles('permission-role');
      expect(paths).to.include('permission-role-list.component.ts');
      expect(paths).to.include('permission-role-detail.component.ts');
      expect(paths).to.include('permission-role-form.component.ts');
      expect(paths).to.include('permission-role-form-embed.component.ts');
      expect(paths).to.include('permission-role-list-actions-cell.component.ts');
      // i18n translations cell: pivots have NO list component, so the cell would
      // be an orphaned, unreferenced file — and pivots cannot be i18n anyway.
      expect(paths).to.include('permission-role-list-translations-cell.component.ts');
      expect(paths).to.include('permission-role.columns.ts');
      // Module and features barrels are excluded by their own path: a bare
      // `index.ts` would match every barrel by suffix, data-access/index.ts too (T-291).
      expect(paths).to.include('permission-role/index.ts');
      expect(paths).to.include('features/index.ts');
      expect(paths).to.not.include('index.ts');
      expect(paths).to.not.include('data-access/index.ts');
      expect(paths).to.include('permission-role.resolvers.ts');
    });
  });

  describe('getPivotFrontendKeptFiles', () => {
    it('returns 4 data-access paths (resolvers excluded — dead code without routes)', () => {
      const paths = getPivotFrontendKeptFiles('permission-role');
      expect(paths).to.have.lengthOf(4);
      expect(paths).to.include('data-access/index.ts');
      expect(paths).to.include('data-access/permission-role.list-config.ts');
      expect(paths).to.include('data-access/permission-role.detail-config.ts');
      expect(paths).to.include('data-access/permission-role.graphql.ts');
    });
  });
});
