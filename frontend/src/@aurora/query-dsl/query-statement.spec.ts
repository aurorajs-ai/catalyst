import {
  LOGICAL_OPERATOR,
  ORDER_DIRECTION,
  WHERE_OPERATOR,
} from '.';
import type { QueryStatement } from '.';

/**
 * Contract spec for the frontend-local Aurora Query DSL vocabulary and types
 * (design D1: local in `@aurora`, no `@aurorajs.dev/core-front` release).
 *
 * The vocabulary and grammar MUST mirror the server-side source of truth
 * (`aurora-core-back/src/domain/persistence/query-dsl/`): bare operator
 * keys, `and`/`or`/`not` connectors, `order: [{ field, dir }]` with dot-paths,
 * and the recursive `relations` node. The type-level assertions below are the
 * anti-theater anchor: they fail the (type-checked) test build if the types
 * regress to the Sequelize shapes (`[Operator.x]`, `[['col','DIR']]`,
 * `$assoc.col$`).
 */
describe('aurora query DSL vocabulary', () => {
  it('exposes exactly the bare where-operator keys of the server DSL', () => {
    expect(WHERE_OPERATOR).toEqual({
      I_LIKE: 'iLike',
      EQ: 'eq',
      NE: 'ne',
      GT: 'gt',
      GTE: 'gte',
      LT: 'lt',
      LTE: 'lte',
      IN: 'in',
      NOT_IN: 'notIn',
      BETWEEN: 'between',
      IS_NULL: 'isNull',
      CONTAINS: 'contains',
      OVERLAP: 'overlap',
    });
  });

  it('exposes exactly the bare logical connectors', () => {
    expect(LOGICAL_OPERATOR).toEqual({
      AND: 'and',
      OR: 'or',
      NOT: 'not',
    });
  });

  it('exposes lowercase order directions', () => {
    expect(ORDER_DIRECTION).toEqual({
      ASC: 'asc',
      DESC: 'desc',
    });
  });
});

describe('QueryStatement type contract', () => {
  it('accepts the canonical DSL statement shape (compile-time anchor)', () => {
    // `satisfies` makes this a compile-time contract: if the local types drift
    // from the server grammar, the test BUILD fails before any assertion runs.
    const statement = {
      where: {
        and: [
          { name: { iLike: '%tag%' } },
          { isActive: { eq: true } },
          { id: { in: ['a', 'b'] } },
          // Relation key nested in `where` = EXISTS filter on the parent rows.
          { role: { name: { iLike: '%admin%' } } },
          { or: [{ code: { eq: 'X' } }, { not: { deletedAt: { isNull: false } } }] },
        ],
      },
      // `relations` shapes the loaded children WITHOUT filtering parents.
      relations: {
        role: true,
        account: { relations: { user: true }, limit: 5, order: [{ field: 'name', dir: 'asc' }] },
      },
      // Dot-path in `field` is the DSL form for ordering by a relation column.
      order: [
        { field: 'role.name', dir: 'asc' },
        { field: 'rowId', dir: 'desc' },
      ],
      limit: 10,
      offset: 0,
    } satisfies QueryStatement;

    expect(statement.order[0]).toEqual({ field: 'role.name', dir: 'asc' });
    expect(statement.relations.role).toBe(true);
  });

  // The "rejects the legacy Sequelize shapes at the type level" negative
  // assertions used to live HERE as `@ts-expect-error` lines — but this file
  // runs through the Angular unit-test builder (esbuild transform), which
  // strips types before execution. `@ts-expect-error` is a `tsc` directive:
  // it was never actually type-checked by the test runner, so the test always
  // passed regardless of whether the DSL types rejected the legacy shapes
  // (decorative coverage, F4 round1 ITEM 4). The negatives now live in
  // `query-statement.type-contract.ts` — a plain `.ts` module (not
  // `.spec.ts`) that IS type-checked, by `ng build` and by
  // `tsc -p tsconfig.app.json --noEmit`.
});
