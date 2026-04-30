import { expect } from 'chai';

import type {
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

import { findFkProperty } from '../../../src/generator/domain/cross-schema-resolver.js';

function makeSchema(
  bc: string,
  mod: string,
  props: Property[],
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamX',
    aggregateProperties: props,
    boundedContextName: bc,
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: mod,
    moduleNames: mod + 's',
  };
}

describe('cross-schema-resolver', () => {
  describe('findFkProperty', () => {
    it('returns the property name when the child has a single many-to-one back-reference', () => {
      const child = makeSchema('iam', 'permission', [
        { name: 'id', type: 'id' },
        {
          name: 'boundedContextId',
          type: 'id',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'boundedContext',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
        },
      ]);

      expect(findFkProperty(child, 'iam/bounded-context')).to.equal(
        'boundedContextId',
      );
    });

    it('returns the FIRST many-to-one back-reference when the child has multiple', () => {
      // Defensive: should not happen often, but the contract is "first by YAML order".
      const child = makeSchema('iam', 'permission', [
        { name: 'id', type: 'id' },
        {
          name: 'firstBcId',
          type: 'id',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'firstBc',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
        },
        {
          name: 'secondBcId',
          type: 'id',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'secondBc',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
        },
      ]);

      expect(findFkProperty(child, 'iam/bounded-context')).to.equal('firstBcId');
    });

    it('throws when the child has no back-reference to the parent', () => {
      const child = makeSchema('iam', 'permission', [
        { name: 'id', type: 'id' },
        { name: 'name', type: 'varchar' },
      ]);

      expect(() => findFkProperty(child, 'iam/bounded-context')).to.throw(
        /No many-to-one back-reference found/,
      );
    });

    it('ignores relationships of other types (one-to-many, many-to-many, one-to-one)', () => {
      const child = makeSchema('iam', 'permission', [
        {
          name: 'siblings',
          type: 'relationship',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/bounded-context',
            type: 'many-to-many',
          },
        },
        {
          name: 'profile',
          type: 'relationship',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/bounded-context',
            type: 'one-to-one',
          },
        },
      ]);

      expect(() => findFkProperty(child, 'iam/bounded-context')).to.throw(
        /No many-to-one back-reference found/,
      );
    });

    it('ignores many-to-one relationships pointing to a different parent', () => {
      const child = makeSchema('iam', 'permission', [
        {
          name: 'roleId',
          type: 'id',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: 'role',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
        },
      ]);

      expect(() => findFkProperty(child, 'iam/bounded-context')).to.throw(
        /No many-to-one back-reference found/,
      );
    });
  });
});
