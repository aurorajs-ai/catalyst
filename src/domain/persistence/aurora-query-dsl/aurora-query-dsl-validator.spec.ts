import { AuroraQueryDslValidator } from './aurora-query-dsl-validator';
import { AuroraQueryDslError } from './aurora-query-dsl.error';

describe('AuroraQueryDslValidator', () => {
  describe('default-deny: unknown operators/keys are rejected', () => {
    it('rejects an unknown operator inside a where leaf', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { name: { bogusOperator: 'x' } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects an unknown top-level block key', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { name: { eq: 'x' } },
          bogusBlock: { foo: 'bar' },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects an unknown key inside a relation node', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          relations: { role: { bogusKey: true } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects an unknown aggregation function', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          aggregation: { fields: [{ fn: 'median', field: 'age' }] },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects an unknown order direction', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          order: [{ field: 'name', dir: 'sideways' }],
        }),
      ).toThrow(AuroraQueryDslError);
    });
  });

  describe('no raw escape hatches', () => {
    it('rejects a raw literal expression inside a where leaf', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { name: { literal: 'DROP TABLE users;' } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects a raw fn/col escape hatch at the top level', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          attributes: { fn: 'COUNT', col: '*' },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects a raw SQL string passed as the where clause itself', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: '1=1; DROP TABLE users;',
        }),
      ).toThrow(AuroraQueryDslError);
    });
  });

  describe('well-formed queries are accepted', () => {
    it('accepts a query using only whitelisted operators and block shapes', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: {
            and: [
              { name: { iLike: '%admin%' } },
              { role: { name: { eq: 'admin' } } },
              { not: { active: { isNull: true } } },
            ],
          },
          relations: {
            role: {
              where: { active: { eq: true } },
              order: [{ field: 'name', dir: 'asc' }],
              limit: 10,
              offset: 0,
              relations: { permissions: true },
            },
          },
          order: [{ field: 'role.name', dir: 'asc' }],
          aggregation: {
            fields: [{ fn: 'avg', field: 'salary', as: 'avgSalary' }],
            groupBy: ['departmentId'],
          },
          limit: 20,
          offset: 0,
        }),
      ).not.toThrow();
    });

    it('accepts a relation key inside where as an EXISTS parent filter', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { role: { name: { iLike: '%admin%' } } },
        }),
      ).not.toThrow();
    });

    it('accepts every whitelisted where operator', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: {
            a: { iLike: '%x%' },
            b: { eq: 1 },
            c: { ne: 2 },
            d: { gt: 3 },
            e: { gte: 4 },
            f: { lt: 5 },
            g: { lte: 6 },
            h: { in: [1, 2, 3] },
            i: { notIn: [4, 5] },
            j: { between: [1, 10] },
            k: { isNull: true },
            l: { contains: ['vip'] },
            m: { overlap: ['eu', 'us'] },
          },
        }),
      ).not.toThrow();
    });

    it('accepts a relation flagged simply with `true`', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          relations: { role: true },
        }),
      ).not.toThrow();
    });
  });

  describe('shape errors are rejected even with whitelisted keys', () => {
    it('rejects a `between` operator that is not a 2-element tuple', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { age: { between: [1, 2, 3] } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects an `and` value that is not an array', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { and: { name: { eq: 'x' } } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects an order entry missing `field`', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          order: [{ dir: 'asc' }],
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects a non-object query statement', () => {
      expect(() => AuroraQueryDslValidator.validate('not-an-object')).toThrow(AuroraQueryDslError);
    });
  });

  describe('limit/offset bounds (security: unbounded pagination)', () => {
    it.each([
      ['negative limit', { limit: -1 }],
      ['float limit', { limit: 1.5 }],
      ['NaN limit', { limit: NaN }],
      ['Infinity limit', { limit: Infinity }],
      ['negative offset', { offset: -10 }],
      ['float offset', { offset: 0.1 }],
      ['NaN offset', { offset: NaN }],
      ['Infinity offset', { offset: Infinity }],
      ['unsafe-integer offset', { offset: Number.MAX_SAFE_INTEGER + 1 }],
    ])('rejects %s', (_label, statement) => {
      expect(() => AuroraQueryDslValidator.validate(statement)).toThrow(AuroraQueryDslError);
    });

    it('rejects a limit above the default cap (10000)', () => {
      expect(() => AuroraQueryDslValidator.validate({ limit: 1e12 })).toThrow(AuroraQueryDslError);
      expect(() => AuroraQueryDslValidator.validate({ limit: 10001 })).toThrow(AuroraQueryDslError);
    });

    it('accepts limits up to the default cap (frontend prefetch uses 1000)', () => {
      expect(() => AuroraQueryDslValidator.validate({ limit: 1000, offset: 0 })).not.toThrow();
      expect(() => AuroraQueryDslValidator.validate({ limit: 10000 })).not.toThrow();
    });

    it('honors a custom maxLimit via validator options', () => {
      expect(() => AuroraQueryDslValidator.validate({ limit: 500 }, { maxLimit: 100 })).toThrow(
        AuroraQueryDslError,
      );
      expect(() =>
        AuroraQueryDslValidator.validate({ limit: 100 }, { maxLimit: 100 }),
      ).not.toThrow();
    });

    it('applies the same bounds inside relation nodes', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ relations: { role: { limit: -5 } } }),
      ).toThrow(AuroraQueryDslError);
      expect(() =>
        AuroraQueryDslValidator.validate({ relations: { role: { limit: 1e12 } } }),
      ).toThrow(AuroraQueryDslError);
    });
  });

  describe('RQB reserved keys are denied as field/relation names (defense-in-depth)', () => {
    it.each(['RAW', 'AND', 'OR', 'NOT'])(
      'rejects "%s" used as a field key in where',
      (reservedKey) => {
        expect(() =>
          AuroraQueryDslValidator.validate({ where: { [reservedKey]: { eq: 1 } } }),
        ).toThrow(AuroraQueryDslError);
      },
    );

    it('rejects a reserved key nested inside a relation where (every depth)', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { role: { RAW: { eq: 1 } } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('rejects a reserved key as a relation name in the relations block', () => {
      expect(() => AuroraQueryDslValidator.validate({ relations: { RAW: true } })).toThrow(
        AuroraQueryDslError,
      );
    });

    it('rejects a reserved key inside a relation node where', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          relations: { role: { where: { NOT: { eq: 1 } } } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('still accepts the lowercase Aurora logical connectors', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { and: [{ name: { eq: 'x' } }], not: { active: { isNull: true } } },
        }),
      ).not.toThrow();
    });
  });

  describe('empty operator objects are rejected (ITEM 4)', () => {
    it('rejects `{ name: {} }` at the top level instead of silently passing as a relation where', () => {
      expect(() => AuroraQueryDslValidator.validate({ where: { name: {} } })).toThrow(
        AuroraQueryDslError,
      );
    });

    it('rejects an empty operator object nested inside a relation where', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          where: { role: { name: {} } },
        }),
      ).toThrow(AuroraQueryDslError);
    });
  });

  describe('dot-path order inside a relation node is rejected (ITEM 6)', () => {
    it('still accepts a dot-path order at the TOP level (routed to the core-builder fallback)', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ order: [{ field: 'role.name', dir: 'asc' }] }),
      ).not.toThrow();
    });

    it('rejects a dot-path order field inside a relation node (no fallback exists at that depth)', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          relations: { role: { order: [{ field: 'permissions.name', dir: 'asc' }] } },
        }),
      ).toThrow(AuroraQueryDslError);
    });

    it('still accepts an own-column order field inside a relation node', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({
          relations: { role: { order: [{ field: 'name', dir: 'asc' }] } },
        }),
      ).not.toThrow();
    });
  });

  describe('overlap accepts a scalar RHS, mirroring contains (ITEM 1)', () => {
    it('accepts a scalar `overlap` RHS the same way it already accepts a scalar `contains` RHS', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ where: { tags: { overlap: 'eu' } } }),
      ).not.toThrow();
    });

    it('still accepts an array `overlap` RHS', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ where: { tags: { overlap: ['eu', 'us'] } } }),
      ).not.toThrow();
    });

    it('still rejects a non-scalar, non-array `overlap` RHS', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ where: { tags: { overlap: { nope: true } } } }),
      ).toThrow(AuroraQueryDslError);
    });

    it('still rejects an `overlap` array containing a non-scalar element', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ where: { tags: { overlap: [{ nope: true }] } } }),
      ).toThrow(AuroraQueryDslError);
    });
  });

  describe('recursion depth cap (security: crafted deep JSON)', () => {
    function nestWhere(depth: number): Record<string, unknown> {
      let clause: Record<string, unknown> = { name: { eq: 'x' } };
      for (let level = 0; level < depth; level++) {
        clause = { not: clause };
      }
      return clause;
    }

    function nestRelations(depth: number): Record<string, unknown> {
      let node: Record<string, unknown> = { role: true };
      for (let level = 0; level < depth; level++) {
        node = { role: { relations: node } };
      }
      return node;
    }

    it('accepts a where tree at the default max depth (10) and rejects one level deeper', () => {
      expect(() => AuroraQueryDslValidator.validate({ where: nestWhere(9) })).not.toThrow();
      expect(() => AuroraQueryDslValidator.validate({ where: nestWhere(10) })).toThrow(
        AuroraQueryDslError,
      );
    });

    it('rejects a deeply nested relations block instead of recursing to a RangeError', () => {
      expect(() => AuroraQueryDslValidator.validate({ relations: nestRelations(50) })).toThrow(
        AuroraQueryDslError,
      );
    });

    it('honors a custom maxDepth via validator options', () => {
      expect(() =>
        AuroraQueryDslValidator.validate({ where: nestWhere(3) }, { maxDepth: 3 }),
      ).toThrow(AuroraQueryDslError);
      expect(() =>
        AuroraQueryDslValidator.validate({ where: nestWhere(2) }, { maxDepth: 3 }),
      ).not.toThrow();
    });

    it('never surfaces a RangeError for extreme depths — always the validation error', () => {
      expect(() => AuroraQueryDslValidator.validate({ where: nestWhere(5000) })).toThrow(
        AuroraQueryDslError,
      );
    });
  });
});
