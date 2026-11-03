import { InternalServerErrorException } from '@nestjs/common';
import { DEFAULT_MAX_DEPTH, QueryStatement } from '../../../../domain/persistence/index.js';
import { registerMaskedPropertySchemas } from '../../../../modules/type-handlers/masked-properties/masked-property-registry.js';
import type { FieldSchema } from '../../../../modules/type-handlers/shared/type-handler.types.js';
import type { DrizzleRelationsContext } from '../drizzle.criteria.js';
import { assertRelationsDeclaredInFieldSchema } from './declared-relation-query.guard.js';
import { RelationNotQueryableError } from './relation-not-queryable.error.js';

const OwnerSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 64 },
];

const ChildSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 64 },
  { name: 'owner', type: 'relation', cardinality: 'one', target: () => OwnerSchema },
];

// `rowId` is deliberately absent: columns the FieldSchema omits on purpose must stay filterable.
const ParentSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 64 },
  { name: 'children', type: 'relation', cardinality: 'many', target: () => ChildSchema },
  { name: 'owner', type: 'relation', cardinality: 'one', target: () => OwnerSchema },
  // Self-referential, like `IamTenant.parent`: a dot-path can walk it without bound.
  { name: 'parent', type: 'relation', cardinality: 'one', target: () => ParentSchema },
];

/**
 * The Drizzle registry knows two relations the FieldSchemas do NOT declare: `ghost` on the parent
 * and `backParent` on the child (the custom-field value -> parent back-relation shape).
 */
const tablesRelations = {
  parentTable: {
    relations: {
      children: { targetTableName: 'childTable' },
      owner: { targetTableName: 'ownerTable' },
      parent: { targetTableName: 'parentTable' },
      ghost: { targetTableName: 'ownerTable' },
    },
  },
  childTable: {
    relations: {
      owner: { targetTableName: 'ownerTable' },
      backParent: { targetTableName: 'parentTable' },
    },
  },
  ownerTable: { relations: {} },
};
const context: DrizzleRelationsContext = {
  tableRelations: tablesRelations.parentTable.relations,
  tablesRelations,
};

const run = (
  statement: unknown,
  // `null` stands for "no Drizzle registry": `undefined` would trigger the default parameter.
  relationsContext: DrizzleRelationsContext | null = context,
  aggregateName = 'Parent',
): void =>
  assertRelationsDeclaredInFieldSchema(
    aggregateName,
    statement as QueryStatement | undefined,
    relationsContext ?? undefined,
  );

const catchError = (fn: () => void): unknown => {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return undefined;
};

function expectRejected(statement: unknown, relation: string, aggregate: string): void {
  const error = catchError(() => run(statement));

  expect(error).toBeInstanceOf(RelationNotQueryableError);
  const rejection = error as RelationNotQueryableError;
  expect(rejection.getStatus()).toBe(400);
  expect(rejection.getResponse()).toMatchObject({
    statusCode: 400,
    translation: 'Errors.RelationNotQueryable',
    params: { relation, aggregate },
  });
}

describe('assertRelationsDeclaredInFieldSchema', () => {
  beforeEach(() => {
    registerMaskedPropertySchemas({ Parent: ParentSchema, Child: ChildSchema, Owner: OwnerSchema });
  });

  afterEach(() => {
    registerMaskedPropertySchemas({});
  });

  describe('the relations block', () => {
    it('rejects an undeclared relation at the root', () => {
      expectRejected({ relations: { ghost: true } }, 'ghost', 'Parent');
    });

    it('rejects an undeclared relation nested inside a declared one, naming the owner of the schema', () => {
      expectRejected(
        { relations: { children: { relations: { backParent: true } } } },
        'children.backParent',
        'Child',
      );
    });

    it('rejects a misspelled relation as a client error even without a Drizzle registry', () => {
      expectRejected({ relations: { nope: true } }, 'nope', 'Parent');
      expect(catchError(() => run({ relations: { nope: true } }, null))).toBeInstanceOf(
        RelationNotQueryableError,
      );
    });

    it('rejects an undeclared key whose node is malformed, because the key itself is the reference', () => {
      expectRejected({ relations: { ghost: null } }, 'ghost', 'Parent');
    });

    it('accepts every declared relation, nested and with shaping', () => {
      expect(() =>
        run({
          relations: {
            children: { where: { name: { eq: 'a' } }, relations: { owner: true } },
            parent: { relations: { owner: true } },
          },
        }),
      ).not.toThrow();
    });
  });

  describe('the where block', () => {
    it('rejects a key that is a Drizzle relation of the table but not a declared one', () => {
      expectRejected({ where: { ghost: { id: { isNull: false } } } }, 'ghost', 'Parent');
    });

    it.each([
      ['and', (inner: unknown) => ({ and: [{ name: { eq: 'a' } }, inner] })],
      ['or', (inner: unknown) => ({ or: [inner] })],
      ['not', (inner: unknown) => ({ not: inner })],
    ])('rejects it nested under %s', (_connector, wrap) => {
      expectRejected({ where: wrap({ ghost: { id: { isNull: false } } }) }, 'ghost', 'Parent');
    });

    it("rejects an undeclared relation inside a declared relation's predicate", () => {
      expectRejected(
        { where: { children: { backParent: { id: { isNull: false } } } } },
        'children.backParent',
        'Child',
      );
    });

    it("rejects an undeclared relation inside a relation node's own where", () => {
      expectRejected(
        { relations: { children: { where: { backParent: { id: { isNull: false } } } } } },
        'children.backParent',
        'Child',
      );
    });

    it('does not reject a column the FieldSchema omits (rowId)', () => {
      expect(() => run({ where: { rowId: { eq: 1 }, name: { eq: 'a' } } })).not.toThrow();
    });

    it('accepts a declared relation predicate, also under a connector', () => {
      expect(() =>
        run({
          where: { or: [{ children: { owner: { name: { eq: 'a' } } } }, { id: { eq: 'x' } }] },
        }),
      ).not.toThrow();
    });

    it('cannot classify where keys without a Drizzle registry, so it leaves them alone', () => {
      expect(() => run({ where: { ghost: { id: { isNull: false } } } }, null)).not.toThrow();
    });

    it('does not treat an inherited object property as a relation', () => {
      expect(() => run({ where: { constructor: { eq: 'a' } } })).not.toThrow();
    });
  });

  describe('order and aggregation dot-paths', () => {
    it('rejects an undeclared non-final segment of an order path', () => {
      expectRejected({ order: [{ field: 'ghost.name', dir: 'asc' }] }, 'ghost', 'Parent');
      expectRejected({ order: [{ field: 'owner.nope.name', dir: 'asc' }] }, 'owner.nope', 'Owner');
    });

    it('rejects an undeclared non-final segment in aggregation field and groupBy', () => {
      expectRejected(
        { aggregation: { fields: [{ fn: 'max', field: 'ghost.name' }], groupBy: ['id'] } },
        'ghost',
        'Parent',
      );
      expectRejected(
        { aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['ghost.name'] } },
        'ghost',
        'Parent',
      );
    });

    it('accepts declared paths and plain columns, including the final segment being unknown', () => {
      expect(() =>
        run({
          order: [{ field: 'parent.owner.name' }, { field: 'name' }, { field: 'owner.rowId' }],
          aggregation: {
            fields: [{ fn: 'count', field: 'children.name' }],
            groupBy: ['owner.name'],
          },
        }),
      ).not.toThrow();
    });

    it('stays bounded for a dot-path repeating a self-referential relation thousands of times', () => {
      // A true self-reference THROUGH the spy: every hop resolves its target by calling it again.
      const spiedSchema: FieldSchema[] = [];
      const targetSpy = vi.fn(() => spiedSchema);
      spiedSchema.push({ name: 'parent', type: 'relation', cardinality: 'one', target: targetSpy });
      registerMaskedPropertySchemas({ Parent: spiedSchema });
      const path = `${'parent.'.repeat(5000)}name`;

      expect(() => run({ order: [{ field: path }] })).not.toThrow();
      // It really walks (more than one hop), and the work follows the nesting maximum, not the
      // path length.
      expect(targetSpy.mock.calls.length).toBeGreaterThan(1);
      expect(targetSpy.mock.calls.length).toBeLessThanOrEqual(DEFAULT_MAX_DEPTH + 1);
    });
  });

  describe('the rejection', () => {
    it('is a 400 whose message never carries a value', () => {
      const error = catchError(() => run({ where: { ghost: { name: { eq: 'sentinel-value' } } } }));

      expect(JSON.stringify((error as RelationNotQueryableError).getResponse())).not.toContain(
        'sentinel-value',
      );
    });
  });

  describe('malformed statements are left to the DSL validator', () => {
    it.each([
      ['a string relations block', { relations: 'children' }],
      ['a null relations block', { relations: null }],
      ['a null node on a declared relation', { relations: { children: null } }],
      ['an array relations block', { relations: ['children'] }],
      [
        'an array relations block inside a relation node',
        { relations: { children: { relations: ['owner'] } } },
      ],
      ['an array where block', { where: [{ ghost: { id: { isNull: false } } }] }],
      [
        'an array where inside a relation node',
        { relations: { children: { where: ['backParent'] } } },
      ],
      ['a string where', { where: 'x' }],
      ['a non-array and', { where: { and: 'x' } }],
      ['a non-array order', { order: 123 }],
      ['a non-string order field', { order: [{ field: 5 }, null] }],
      ['an aggregation without fields', { aggregation: {} }],
      ['a non-string groupBy entry', { aggregation: { fields: [], groupBy: [7] } }],
    ])('skips %s', (_label, statement) => {
      expect(() => run(statement)).not.toThrow();
    });

    it('is a no-op for an undefined statement', () => {
      expect(() => run(undefined)).not.toThrow();
    });
  });

  describe('an aggregate without a registered FieldSchema', () => {
    it.each([
      ['a relations block', { relations: { children: true } }],
      ['an order dot-path', { order: [{ field: 'owner.name' }] }],
      ['an aggregation dot-path', { aggregation: { fields: [], groupBy: ['owner.name'] } }],
      ['a where key that is a Drizzle relation', { where: { children: { name: { eq: 'a' } } } }],
    ])('fails closed with a 500 naming the aggregate on %s', (_label, statement) => {
      const error = catchError(() => run(statement, context, 'Unregistered'));

      expect(error).toBeInstanceOf(InternalServerErrorException);
      expect((error as InternalServerErrorException).getStatus()).toBe(500);
      expect((error as InternalServerErrorException).message).toContain('Unregistered');
    });

    it('executes unchanged when the statement references no relation', () => {
      expect(() =>
        run(
          {
            where: { name: { eq: 'a' }, or: [{ id: { eq: 'x' } }] },
            order: [{ field: 'name' }],
            relations: {},
          },
          context,
          'Unregistered',
        ),
      ).not.toThrow();
    });
  });
});
