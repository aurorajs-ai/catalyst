import type { ColumnFilter, FilterTree, LabeledColumn } from '../types';
import { toColumnFilters, toFilterTree } from './filter-tree-adapters';

const COLUMNS: LabeledColumn[] = [
  { key: 'name', label: 'Name' },
  { key: 'code', label: 'Code' },
];

const FILTERS: ColumnFilter[] = [
  { column: 'name', columnLabel: 'Name', operator: 'contains', value: 'acme' },
  { column: 'code', columnLabel: 'Code', operator: 'startsWith', value: 'A-' },
];

describe('filter tree adapters', () => {
  it('maps an empty filter list to no tree', () => {
    expect(toFilterTree([])).toBeNull();
  });

  it('maps column filters to a flat and keeping the UI-intent operators', () => {
    expect(toFilterTree(FILTERS)).toEqual({
      and: [
        { c: 'name', o: 'contains', v: 'acme' },
        { c: 'code', o: 'startsWith', v: 'A-' },
      ],
    });
  });

  it('maps a flat root and back 1:1, resolving the label from the columns', () => {
    const tree: FilterTree = {
      and: [
        { c: 'code', o: 'equals', v: 'A-1' },
        { c: 'name', o: 'contains', v: 'x' },
      ],
    };

    expect(toColumnFilters(tree, COLUMNS)).toEqual([
      { column: 'code', columnLabel: 'Code', operator: 'equals', value: 'A-1' },
      { column: 'name', columnLabel: 'Name', operator: 'contains', value: 'x' },
    ]);
  });

  it('falls back to the column key when the label is unknown', () => {
    const tree: FilterTree = { and: [{ c: 'customField.abc', o: 'equals', v: '1' }] };

    expect(toColumnFilters(tree, COLUMNS)[0].columnLabel).toBe('customField.abc');
  });

  it('round-trips column filters through the tree', () => {
    const tree = toFilterTree(FILTERS);

    expect(tree).not.toBeNull();
    expect(toColumnFilters(tree as FilterTree, COLUMNS)).toEqual(FILTERS);
  });

  it('refuses a tree the flat filter UI cannot represent instead of flattening it', () => {
    const orTree: FilterTree = { or: [{ c: 'name', o: 'contains', v: 'a' }] };
    const nested: FilterTree = { and: [{ and: [{ c: 'name', o: 'contains', v: 'a' }] }] };

    expect(() => toColumnFilters(orTree, COLUMNS)).toThrow();
    expect(() => toColumnFilters(nested, COLUMNS)).toThrow();
  });
});
