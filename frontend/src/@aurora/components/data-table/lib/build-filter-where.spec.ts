import type { QueryStatement } from '../../../query-dsl';
import { buildFilterWhere } from './build-filter-where';
import type { CustomFieldFilter } from './custom-field-column';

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

  describe('synthetic custom-field column filters (design.md D4)', () => {
    it('filters a select column by a single option using eq on valueOptionId', () => {
      const filter: CustomFieldFilter = {
        kind: 'customField',
        definitionId: 'def-1',
        valueColumn: 'valueOptionId',
        condition: { eq: 'opt-1' },
      };

      expect(buildFilterWhere([filter])).toEqual({
        customFieldValues: {
          and: [{ definitionId: { eq: 'def-1' } }, { valueOptionId: { eq: 'opt-1' } }],
        },
      });
    });

    it('filters a select column by multiple options using in on valueOptionId', () => {
      const filter: CustomFieldFilter = {
        kind: 'customField',
        definitionId: 'def-1',
        valueColumn: 'valueOptionId',
        condition: { in: ['opt-1', 'opt-2'] },
      };

      expect(buildFilterWhere([filter])).toEqual({
        customFieldValues: {
          and: [
            { definitionId: { eq: 'def-1' } },
            { valueOptionId: { in: ['opt-1', 'opt-2'] } },
          ],
        },
      });
    });

    it('filters a multiselect column requiring one option using contains on valueOptionIds', () => {
      const filter: CustomFieldFilter = {
        kind: 'customField',
        definitionId: 'def-2',
        valueColumn: 'valueOptionIds',
        condition: { contains: 'opt-1' },
      };

      expect(buildFilterWhere([filter])).toEqual({
        customFieldValues: {
          and: [{ definitionId: { eq: 'def-2' } }, { valueOptionIds: { contains: 'opt-1' } }],
        },
      });
    });

    it('filters a multiselect column intersecting a set of options using overlap on valueOptionIds', () => {
      const filter: CustomFieldFilter = {
        kind: 'customField',
        definitionId: 'def-2',
        valueColumn: 'valueOptionIds',
        condition: { overlap: ['opt-1', 'opt-2'] },
      };

      expect(buildFilterWhere([filter])).toEqual({
        customFieldValues: {
          and: [
            { definitionId: { eq: 'def-2' } },
            { valueOptionIds: { overlap: ['opt-1', 'opt-2'] } },
          ],
        },
      });
    });

    it('combines a plain column filter and a synthetic custom-field filter under bare and (regression + extension coexist)', () => {
      const customFilter: CustomFieldFilter = {
        kind: 'customField',
        definitionId: 'def-1',
        valueColumn: 'valueOptionId',
        condition: { eq: 'opt-1' },
      };

      expect(
        buildFilterWhere([
          { column: 'name', columnLabel: 'Name', operator: 'equals', value: 'x' },
          customFilter,
        ]),
      ).toEqual({
        and: [
          { name: { eq: 'x' } },
          {
            customFieldValues: {
              and: [{ definitionId: { eq: 'def-1' } }, { valueOptionId: { eq: 'opt-1' } }],
            },
          },
        ],
      });
    });
  });
});
