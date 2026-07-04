import type { QueryStatement } from '../../../query-dsl';
import { buildFilterWhere } from './build-filter-where';

describe('buildFilterWhere', () => {
  it('returns undefined when filters is empty', () => {
    expect(buildFilterWhere([])).toBeUndefined();
  });

  it('returns a single unwrapped condition when only one filter is provided', () => {
    expect(
      buildFilterWhere([
        { column: 'name', columnLabel: 'Name', operator: 'contains', value: 'tag' },
      ]),
    ).toEqual({ name: { iLike: '%tag%' } });
  });

  it('combines multiple filters with bare and', () => {
    expect(
      buildFilterWhere([
        { column: 'name', columnLabel: 'Name', operator: 'contains', value: 'tag' },
        { column: 'code', columnLabel: 'Code', operator: 'equals', value: 'X' },
      ]),
    ).toEqual({
      and: [{ name: { iLike: '%tag%' } }, { code: { eq: 'X' } }],
    });
  });

  it('maps greaterThan / lessThan to bare gt / lt', () => {
    expect(
      buildFilterWhere([
        { column: 'total', columnLabel: 'Total', operator: 'greaterThan', value: '5' },
        { column: 'total', columnLabel: 'Total', operator: 'lessThan', value: '9' },
      ]),
    ).toEqual({
      and: [{ total: { gt: '5' } }, { total: { lt: '9' } }],
    });
  });

  it('nests dotted column ids as relation objects (EXISTS filter), not $...$ keys', () => {
    expect(
      buildFilterWhere([
        {
          column: 'boundedContext.name',
          columnLabel: 'Bounded Context',
          operator: 'contains',
          value: 'iam',
        },
      ]),
    ).toEqual({ boundedContext: { name: { iLike: '%iam%' } } });
  });

  it('translates startsWith / endsWith to iLike with the right wildcards', () => {
    expect(
      buildFilterWhere([
        { column: 'name', columnLabel: 'Name', operator: 'startsWith', value: 'a' },
        { column: 'code', columnLabel: 'Code', operator: 'endsWith', value: 'z' },
      ]),
    ).toEqual({
      and: [{ name: { iLike: 'a%' } }, { code: { iLike: '%z' } }],
    });
  });

  it('emits a where assignable to the DSL statement contract (compile-time anchor)', () => {
    const statement = {
      where: buildFilterWhere([
        { column: 'boundedContext.name', columnLabel: 'BC', operator: 'contains', value: 'iam' },
        { column: 'name', columnLabel: 'Name', operator: 'equals', value: 'x' },
      ]),
    } satisfies QueryStatement;
    expect(statement.where).toBeDefined();
  });
});
