import type { OrderClause } from '../../../query-dsl';
import { buildSortOrder } from './build-sort-order';

describe('buildSortOrder', () => {
  it('returns the fallback when sorting is empty', () => {
    expect(buildSortOrder([])).toEqual([{ field: 'rowId', dir: 'desc' }]);
  });

  it('honors the fallback column and direction overrides', () => {
    expect(buildSortOrder([], 'createdAt', 'asc')).toEqual([{ field: 'createdAt', dir: 'asc' }]);
  });

  it('maps a single sort entry and appends the fallback', () => {
    expect(buildSortOrder([{ id: 'name', desc: false }])).toEqual([
      { field: 'name', dir: 'asc' },
      { field: 'rowId', dir: 'asc' },
    ]);
  });

  it('does not duplicate the fallback when it is already in the sort', () => {
    expect(buildSortOrder([{ id: 'rowId', desc: true }])).toEqual([
      { field: 'rowId', dir: 'desc' },
    ]);
  });

  it('keeps the dot-path in field for relation columns (no array split)', () => {
    expect(buildSortOrder([{ id: 'boundedContext.name', desc: false }])).toEqual([
      { field: 'boundedContext.name', dir: 'asc' },
      { field: 'rowId', dir: 'asc' },
    ]);
  });

  it('mixes flat and relation entries while keeping the primary direction for the fallback', () => {
    expect(
      buildSortOrder([
        { id: 'boundedContext.name', desc: true },
        { id: 'name', desc: false },
      ]),
    ).toEqual([
      { field: 'boundedContext.name', dir: 'desc' },
      { field: 'name', dir: 'asc' },
      { field: 'rowId', dir: 'desc' },
    ]);
  });

  it('emits entries assignable to the DSL order contract (compile-time anchor)', () => {
    // If the builder regressed to the Sequelize `string[][]` shape, this
    // `satisfies`-typed assignment would fail the type-checked test build.
    const order: OrderClause[] = buildSortOrder([{ id: 'name', desc: false }]);
    expect(order.every((entry) => typeof entry.field === 'string')).toBe(true);
    expect(order.every((entry) => entry.dir === 'asc' || entry.dir === 'desc')).toBe(true);
  });
});
