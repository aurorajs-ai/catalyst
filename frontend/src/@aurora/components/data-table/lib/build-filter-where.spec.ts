import type { QueryStatement } from '../../../query-dsl';
import type { ColumnFilter, DataTableColumnDef, FilterTree } from '../types';
import { buildFilterWhere } from './build-filter-where';
import { CUSTOM_FIELD_COLUMN_PREFIX, type CustomFieldFilter } from './custom-field-column';
import {
  resolveCustomFieldFilter,
  type CustomFieldFilterMeta,
} from './resolve-custom-field-filter';

const COLUMNS: DataTableColumnDef<Record<string, unknown>>[] = [
  { id: 'name', filterable: true, filter: { type: 'text' } },
  { id: 'code', filterable: true, filter: { type: 'text' } },
  { id: 'boundedContext.name', filterable: true, filter: { type: 'text' } },
  { id: 'amount', filterable: true, filter: { type: 'number' } },
  { id: 'due', filterable: true, filter: { type: 'date' } },
  { id: 'when', filterable: true, filter: { type: 'dateTime' } },
  { id: 'flag', filterable: true, filter: { type: 'boolean' } },
  { id: 'recordId', filterable: true, filter: { type: 'id' } },
  {
    id: 'status',
    filterable: true,
    filter: { type: 'enum', options: ['open', 'paid', 'void'], i18nPrefix: 'a.b.Status' },
  },
  {
    id: 'tags',
    filterable: true,
    filter: { type: 'enumArray', options: ['a', 'b'], i18nPrefix: 'a.b.Tags' },
  },
  { id: 'labels', filterable: true, filter: { type: 'textArray' } },
  {
    id: 'legalEntity.name',
    filterable: true,
    filter: { type: 'relation', field: 'legalEntityId' },
  },
  {
    id: `${CUSTOM_FIELD_COLUMN_PREFIX}def-1`,
    filterable: true,
    filter: { type: 'text' },
    customField: { definitionId: 'def-1', type: 'select' },
  },
  { id: 'plain', label: 'Not filterable' },
];

function and(...children: unknown[]): FilterTree {
  return { and: children } as FilterTree;
}

function or(...children: unknown[]): FilterTree {
  return { or: children } as FilterTree;
}

describe('buildFilterWhere', () => {
  describe('groups', () => {
    it('returns undefined for a null tree', () => {
      expect(buildFilterWhere(null, COLUMNS)).toBeUndefined();
    });

    it('unwraps a group with a single leaf', () => {
      expect(buildFilterWhere(and({ c: 'name', o: 'contains', v: 'tag' }), COLUMNS)).toEqual({
        name: { iLike: '%tag%' },
      });
    });

    it('combines the children of an and group with a bare and', () => {
      expect(
        buildFilterWhere(
          and({ c: 'name', o: 'contains', v: 'tag' }, { c: 'code', o: 'equals', v: 'X' }),
          COLUMNS,
        ),
      ).toEqual({ and: [{ name: { iLike: '%tag%' } }, { code: { eq: 'X' } }] });
    });

    it('combines the children of an or group with a bare or', () => {
      expect(
        buildFilterWhere(
          or({ c: 'name', o: 'contains', v: 'a' }, { c: 'code', o: 'equals', v: 'b' }),
          COLUMNS,
        ),
      ).toEqual({ or: [{ name: { iLike: '%a%' } }, { code: { eq: 'b' } }] });
    });

    it('compiles a nested subgroup', () => {
      const tree = and(
        { c: 'name', o: 'contains', v: 'a' },
        or({ c: 'code', o: 'equals', v: '1' }, { c: 'code', o: 'equals', v: '2' }),
      );

      expect(buildFilterWhere(tree, COLUMNS)).toEqual({
        and: [{ name: { iLike: '%a%' } }, { or: [{ code: { eq: '1' } }, { code: { eq: '2' } }] }],
      });
    });

    it('unwraps a subgroup with a single leaf', () => {
      const tree = or(
        { c: 'name', o: 'contains', v: 'a' },
        and({ c: 'code', o: 'equals', v: '1' }),
      );

      expect(buildFilterWhere(tree, COLUMNS)).toEqual({
        or: [{ name: { iLike: '%a%' } }, { code: { eq: '1' } }],
      });
    });

    it('produces no condition for an empty group and never an empty and/or', () => {
      expect(buildFilterWhere(and(), COLUMNS)).toBeUndefined();
      expect(buildFilterWhere(and({ c: 'name', o: 'contains', v: 'a' }, or()), COLUMNS)).toEqual({
        name: { iLike: '%a%' },
      });
    });

    it('throws on a leaf whose column is unknown', () => {
      expect(() => buildFilterWhere(and({ c: 'ghost', o: 'contains', v: 'a' }), COLUMNS)).toThrow(
        /ghost/,
      );
    });

    it('throws on a leaf whose column is not filterable', () => {
      expect(() => buildFilterWhere(and({ c: 'plain', o: 'contains', v: 'a' }), COLUMNS)).toThrow(
        /plain/,
      );
    });

    it('emits a where assignable to the DSL statement contract (compile-time anchor)', () => {
      const statement = {
        where: buildFilterWhere(
          and(
            { c: 'boundedContext.name', o: 'contains', v: 'iam' },
            { c: 'amount', o: 'between', v: ['1', ''] },
          ),
          COLUMNS,
        ),
      } satisfies QueryStatement;
      expect(statement.where).toBeDefined();
    });
  });

  describe('text columns', () => {
    it.each([
      ['contains', 'tag', { iLike: '%tag%' }],
      ['startsWith', 'tag', { iLike: 'tag%' }],
      ['endsWith', 'tag', { iLike: '%tag' }],
      ['equals', 'tag', { eq: 'tag' }],
    ])('compiles %s', (operator, value, expected) => {
      expect(buildFilterWhere(and({ c: 'name', o: operator, v: value }), COLUMNS)).toEqual({
        name: expected,
      });
    });

    it('nests a dot-path id as a relation object (EXISTS filter), not a $...$ key', () => {
      expect(
        buildFilterWhere(and({ c: 'boundedContext.name', o: 'contains', v: 'iam' }), COLUMNS),
      ).toEqual({ boundedContext: { name: { iLike: '%iam%' } } });
    });

    it('throws on an operator the text type does not have', () => {
      expect(() => buildFilterWhere(and({ c: 'name', o: 'greaterThan', v: 'a' }), COLUMNS)).toThrow(
        /greaterThan/,
      );
    });
  });

  describe('number columns', () => {
    it('compiles equals to a numeric eq', () => {
      expect(buildFilterWhere(and({ c: 'amount', o: 'equals', v: '15' }), COLUMNS)).toEqual({
        amount: { eq: 15 },
      });
    });

    it('compiles between to inclusive gte and lte', () => {
      expect(
        buildFilterWhere(and({ c: 'amount', o: 'between', v: ['10', '20'] }), COLUMNS),
      ).toEqual({ amount: { gte: 10, lte: 20 } });
    });

    it('leaves an empty bound out', () => {
      expect(buildFilterWhere(and({ c: 'amount', o: 'between', v: ['10', ''] }), COLUMNS)).toEqual({
        amount: { gte: 10 },
      });
      expect(
        buildFilterWhere(and({ c: 'amount', o: 'between', v: ['', '20.5'] }), COLUMNS),
      ).toEqual({ amount: { lte: 20.5 } });
    });
  });

  describe('date and dateTime columns', () => {
    it('compiles a date range on the YYYY-MM-DD strings', () => {
      expect(
        buildFilterWhere(and({ c: 'due', o: 'between', v: ['2026-01-01', '2026-01-31'] }), COLUMNS),
      ).toEqual({ due: { gte: '2026-01-01', lte: '2026-01-31' } });
    });

    it('compiles a dateTime range on the exact instants', () => {
      expect(
        buildFilterWhere(
          and({
            c: 'when',
            o: 'between',
            v: ['2026-01-01T08:00:00.000Z', '2026-01-01T17:30:00.000Z'],
          }),
          COLUMNS,
        ),
      ).toEqual({ when: { gte: '2026-01-01T08:00:00.000Z', lte: '2026-01-01T17:30:00.000Z' } });
    });

    it('leaves an open bound out', () => {
      expect(
        buildFilterWhere(and({ c: 'due', o: 'between', v: ['2026-01-01', ''] }), COLUMNS),
      ).toEqual({ due: { gte: '2026-01-01' } });
      expect(
        buildFilterWhere(and({ c: 'due', o: 'between', v: ['', '2026-01-31'] }), COLUMNS),
      ).toEqual({
        due: { lte: '2026-01-31' },
      });
    });

    it('keeps gte and lte in one condition inside an or group', () => {
      const tree = or(
        { c: 'amount', o: 'between', v: ['10', '20'] },
        { c: 'code', o: 'equals', v: 'X' },
      );

      expect(buildFilterWhere(tree, COLUMNS)).toEqual({
        or: [{ amount: { gte: 10, lte: 20 } }, { code: { eq: 'X' } }],
      });
    });
  });

  describe('boolean, enum and array columns', () => {
    it('compiles boolean equals to a real boolean', () => {
      expect(buildFilterWhere(and({ c: 'flag', o: 'equals', v: 'true' }), COLUMNS)).toEqual({
        flag: { eq: true },
      });
      expect(buildFilterWhere(and({ c: 'flag', o: 'equals', v: 'false' }), COLUMNS)).toEqual({
        flag: { eq: false },
      });
    });

    it('compiles enum in and notIn', () => {
      expect(buildFilterWhere(and({ c: 'status', o: 'in', v: ['open', 'paid'] }), COLUMNS)).toEqual(
        {
          status: { in: ['open', 'paid'] },
        },
      );
      expect(buildFilterWhere(and({ c: 'status', o: 'notIn', v: ['void'] }), COLUMNS)).toEqual({
        status: { notIn: ['void'] },
      });
    });

    it('compiles enumArray overlap', () => {
      expect(buildFilterWhere(and({ c: 'tags', o: 'overlap', v: ['a', 'b'] }), COLUMNS)).toEqual({
        tags: { overlap: ['a', 'b'] },
      });
    });

    it('compiles textArray contains to a one-element array', () => {
      expect(buildFilterWhere(and({ c: 'labels', o: 'contains', v: 'urgent' }), COLUMNS)).toEqual({
        labels: { contains: ['urgent'] },
      });
    });
  });

  describe('id columns', () => {
    const UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

    it('compiles a valid uuid to an equality on the column', () => {
      expect(buildFilterWhere(and({ c: 'recordId', o: 'equals', v: UUID }), COLUMNS)).toEqual({
        recordId: { eq: UUID },
      });
    });

    it('accepts a uuid in upper case', () => {
      expect(
        buildFilterWhere(and({ c: 'recordId', o: 'equals', v: UUID.toUpperCase() }), COLUMNS),
      ).toEqual({ recordId: { eq: UUID.toUpperCase() } });
    });

    it.each(['', 'abc', `${UUID}0`, ` ${UUID}`, '3f2504e0-4f89-41d3-9a0c'])(
      'sends nothing for the invalid value "%s"',
      (value) => {
        expect(
          buildFilterWhere(and({ c: 'recordId', o: 'equals', v: value }), COLUMNS),
        ).toBeUndefined();
      },
    );

    it('drops the invalid leaf and keeps its valid sibling', () => {
      expect(
        buildFilterWhere(
          and({ c: 'recordId', o: 'equals', v: 'abc' }, { c: 'name', o: 'equals', v: 'x' }),
          COLUMNS,
        ),
      ).toEqual({ name: { eq: 'x' } });
    });

    it('rejects an operator other than equals (a partial match is ILIKE, which a uuid column cannot run)', () => {
      expect(() =>
        buildFilterWhere(and({ c: 'recordId', o: 'contains', v: UUID }), COLUMNS),
      ).toThrow(/not valid for column "recordId"/);
    });
  });

  describe('relation columns', () => {
    it('compiles in flat on the foreign key, never nested', () => {
      expect(
        buildFilterWhere(and({ c: 'legalEntity.name', o: 'in', v: ['id-1', 'id-2'] }), COLUMNS),
      ).toEqual({ legalEntityId: { in: ['id-1', 'id-2'] } });
    });

    it('compiles notIn flat on the foreign key', () => {
      expect(
        buildFilterWhere(and({ c: 'legalEntity.name', o: 'notIn', v: ['id-1'] }), COLUMNS),
      ).toEqual({ legalEntityId: { notIn: ['id-1'] } });
    });
  });

  describe('custom-field columns (unchanged path)', () => {
    const columnId = `${CUSTOM_FIELD_COLUMN_PREFIX}def-1`;
    const leaf = { c: columnId, o: 'contains', v: 'red' };

    it('compiles a leaf the resolver turns into a customField descriptor to the old fragment', () => {
      const descriptor: CustomFieldFilter = {
        kind: 'customField',
        definitionId: 'def-1',
        valueColumn: 'valueOptionId',
        condition: { in: ['opt-1', 'opt-2'] },
      };
      const seen: ColumnFilter[] = [];
      const where = buildFilterWhere(and(leaf), COLUMNS, (filter) => {
        seen.push(filter);
        return descriptor;
      });

      expect(where).toEqual({
        customFieldValues: {
          and: [{ definitionId: { eq: 'def-1' } }, { valueOptionId: { in: ['opt-1', 'opt-2'] } }],
        },
      });
      expect(seen).toEqual([
        { column: columnId, columnLabel: columnId, operator: 'contains', value: 'red' },
      ]);
    });

    it('goes through the real custom-field resolution with the select option catalog', () => {
      const definitions = new Map<string, CustomFieldFilterMeta>([
        ['def-1', { type: 'select', resolveOptionIds: () => ['opt-9'] }],
      ]);

      expect(
        buildFilterWhere(and(leaf), COLUMNS, (filter) =>
          resolveCustomFieldFilter(filter, definitions),
        ),
      ).toEqual({
        customFieldValues: {
          and: [{ definitionId: { eq: 'def-1' } }, { valueOptionId: { in: ['opt-9'] } }],
        },
      });
    });

    it('nests a returned ColumnFilter exactly as the flat compiler did', () => {
      const expected = { customField: { 'def-1': { iLike: '%red%' } } };

      expect(buildFilterWhere(and(leaf), COLUMNS, (filter) => filter)).toEqual(expected);
      expect(buildFilterWhere(and(leaf), COLUMNS)).toEqual(expected);
    });

    it('applies the six old operators with their old leaves', () => {
      const compile = (o: string, v: string) =>
        buildFilterWhere(and({ c: columnId, o, v }), COLUMNS);

      expect(compile('equals', 'x')).toEqual({ customField: { 'def-1': { eq: 'x' } } });
      expect(compile('startsWith', 'x')).toEqual({ customField: { 'def-1': { iLike: 'x%' } } });
      expect(compile('endsWith', 'x')).toEqual({ customField: { 'def-1': { iLike: '%x' } } });
      expect(compile('greaterThan', '5')).toEqual({ customField: { 'def-1': { gt: '5' } } });
      expect(compile('lessThan', '5')).toEqual({ customField: { 'def-1': { lt: '5' } } });
    });

    it('combines a typed static leaf and a custom-field leaf in one group', () => {
      const where = buildFilterWhere(
        and({ c: 'name', o: 'equals', v: 'x' }, leaf),
        COLUMNS,
        () => ({
          kind: 'customField',
          definitionId: 'def-1',
          valueColumn: 'valueOptionId',
          condition: { eq: 'opt-1' },
        }),
      );

      expect(where).toEqual({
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

    it('drops a leaf the resolver drops and prunes the group it empties', () => {
      const dropAll = () => undefined;

      expect(buildFilterWhere(and(leaf), COLUMNS, dropAll)).toBeUndefined();
      expect(
        buildFilterWhere(and({ c: 'name', o: 'equals', v: 'x' }, or(leaf, leaf)), COLUMNS, dropAll),
      ).toEqual({ name: { eq: 'x' } });
      expect(
        buildFilterWhere(or({ c: 'name', o: 'equals', v: 'x' }, leaf), COLUMNS, dropAll),
      ).toEqual({ name: { eq: 'x' } });
    });
  });
});
