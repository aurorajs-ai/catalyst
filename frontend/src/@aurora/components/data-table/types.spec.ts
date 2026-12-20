import type {
  ColumnFilterSpec,
  DataTableColumnDef,
  FilterLeaf,
  OptionsColumnFilter,
  TableId,
} from './types';
import {
  COLUMN_FILTER_TYPE,
  CUSTOM_FIELD_FILTER_OPERATORS,
  DEFAULT_PAGE_SIZE_OPTIONS,
  FILTER_OPERATORS,
  FILTER_OPERATORS_BY_TYPE,
} from './types';

describe('data-table shared constants', () => {
  it('declares the single filter operator vocabulary', () => {
    expect([...FILTER_OPERATORS]).toEqual([
      'contains',
      'equals',
      'startsWith',
      'endsWith',
      'greaterThan',
      'lessThan',
      'between',
      'in',
      'notIn',
      'overlap',
    ]);
  });

  it('declares the ten column filter types', () => {
    expect(Object.values(COLUMN_FILTER_TYPE).sort()).toEqual(
      [
        'boolean',
        'date',
        'dateTime',
        'enum',
        'enumArray',
        'id',
        'number',
        'relation',
        'text',
        'textArray',
      ].sort(),
    );
    expect(COLUMN_FILTER_TYPE.DATE_TIME).toBe('dateTime');
    expect(COLUMN_FILTER_TYPE.ID).toBe('id');
  });

  it('declares exactly the operators of each filter type', () => {
    expect(FILTER_OPERATORS_BY_TYPE).toEqual({
      text: ['contains', 'equals', 'startsWith', 'endsWith'],
      number: ['equals', 'between'],
      date: ['between'],
      dateTime: ['between'],
      boolean: ['equals'],
      id: ['equals'],
      enum: ['in', 'notIn'],
      relation: ['in', 'notIn'],
      enumArray: ['overlap'],
      textArray: ['contains'],
    });
  });

  it('keeps the six pre-change operators for custom-field columns', () => {
    expect([...CUSTOM_FIELD_FILTER_OPERATORS]).toEqual([
      'contains',
      'equals',
      'startsWith',
      'endsWith',
      'greaterThan',
      'lessThan',
    ]);
  });

  it('declares the default page size options', () => {
    expect([...DEFAULT_PAGE_SIZE_OPTIONS]).toEqual([5, 10, 20, 10000]);
  });
});

describe('TableId', () => {
  it('accepts three and four segment ids and rejects fewer', () => {
    const list: TableId = 'iam.tag.list';
    const viewer: TableId = 'reporting.report.viewer.abc';
    // @ts-expect-error two segments are not a table id
    const twoSegments: TableId = 'iam.tag';
    // @ts-expect-error one segment is not a table id
    const oneSegment: TableId = 'list';

    expect([list, viewer, twoSegments, oneSegment]).toHaveLength(4);
  });
});

describe('column filter declaration (compile-time)', () => {
  it('requires a filter when filterable is true', () => {
    const typed: DataTableColumnDef<Record<string, unknown>> = {
      id: 'name',
      filterable: true,
      filter: { type: 'text' },
    };
    // @ts-expect-error a filterable column must declare its filter type
    const untyped: DataTableColumnDef<Record<string, unknown>> = { id: 'name', filterable: true };
    const plain: DataTableColumnDef<Record<string, unknown>> = { id: 'name' };

    expect([typed, untyped, plain]).toHaveLength(3);
  });

  it('requires options and i18nPrefix on an options filter', () => {
    const full: OptionsColumnFilter = { type: 'enum', options: ['a'], i18nPrefix: 'bc.mod.Status' };
    // @ts-expect-error options and i18nPrefix are required
    const bare: ColumnFilterSpec = { type: 'enum' };
    // @ts-expect-error i18nPrefix is required
    const noPrefix: OptionsColumnFilter = { type: 'enumArray', options: ['a'] };

    expect([full, bare, noPrefix]).toHaveLength(3);
  });

  it('accepts a string or a string array as the leaf value', () => {
    const single: FilterLeaf = { c: 'name', o: 'contains', v: 'a' };
    const list: FilterLeaf = { c: 'status', o: 'in', v: ['a', 'b'] };
    // @ts-expect-error a number is not a leaf value
    const wrong: FilterLeaf = { c: 'name', o: 'contains', v: 1 };

    expect([single, list, wrong]).toHaveLength(3);
  });
});
