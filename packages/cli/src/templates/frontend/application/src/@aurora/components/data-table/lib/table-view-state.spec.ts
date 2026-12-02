import type { ColumnLayout } from '../services/data-table-layout-store';
import type { TableViewState } from '../services/data-table-views-store';
import type { FilterTree } from '../types';
import { encodeFilterTree } from './filter-tree-codec';
import { buildViewState, isViewModified } from './table-view-state';

const TREE: FilterTree = { and: [{ c: 'name', o: 'contains', v: 'x' }] };
const FILTER = encodeFilterTree(TREE);

const LAYOUT: ColumnLayout = {
  columnPinning: { left: ['a'], right: [] },
  columnVisibility: { c: false },
  columnOrder: ['a', 'b', 'c'],
};

/** Mutates nothing: returns a copy of the layout with the given override. */
function layout(overrides: Partial<ColumnLayout> = {}): ColumnLayout {
  return { ...structuredClone(LAYOUT), ...overrides };
}

describe('buildViewState', () => {
  it('takes filter and sort from the params and the columns from the layout', () => {
    expect(buildViewState({ filter: FILTER, sort: '-name' }, LAYOUT)).toEqual({
      filter: FILTER,
      sort: '-name',
      columns: LAYOUT,
    });
  });

  it('never carries search, page, size or view', () => {
    const state = buildViewState(
      { search: 'acme', page: '3', size: '50', view: 'view-a', sort: 'name' },
      LAYOUT,
    );

    expect(Object.keys(state).sort()).toEqual(['columns', 'sort']);
  });

  it('omits the filter and the sort when the params have none', () => {
    expect(Object.keys(buildViewState({}, LAYOUT))).toEqual(['columns']);
  });
});

describe('isViewModified', () => {
  const reference: TableViewState = { filter: FILTER, sort: '-name', columns: LAYOUT };
  const current = { filter: FILTER, sort: '-name' };

  it('is false when filter, sort and columns match', () => {
    expect(isViewModified(current, layout(), reference)).toBe(false);
  });

  it('ignores search, page, size and view', () => {
    expect(
      isViewModified(
        { ...current, search: 'acme', page: '3', size: '50', view: 'view-a' },
        layout(),
        reference,
      ),
    ).toBe(false);
  });

  it('is true when the sort differs', () => {
    expect(isViewModified({ ...current, sort: 'name' }, layout(), reference)).toBe(true);
    expect(isViewModified({ filter: FILTER }, layout(), reference)).toBe(true);
  });

  it('is true when the filter differs, is added or is removed', () => {
    const other = encodeFilterTree({ and: [{ c: 'name', o: 'contains', v: 'y' }] });

    expect(isViewModified({ ...current, filter: other }, layout(), reference)).toBe(true);
    expect(isViewModified({ sort: '-name' }, layout(), reference)).toBe(true);
    expect(isViewModified(current, layout(), { sort: '-name', columns: LAYOUT })).toBe(true);
  });

  it('compares filters canonically: a non-canonical stored string is not a modification', () => {
    // Same tree, JSON with whitespace: another base64url string.
    const spaced = btoa(JSON.stringify(TREE, null, 2))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(spaced).not.toBe(FILTER);

    expect(isViewModified(current, layout(), { ...reference, filter: spaced })).toBe(false);
  });

  it('reads an undecodable stored filter as modified', () => {
    expect(isViewModified(current, layout(), { ...reference, filter: '!!not-base64!!' })).toBe(
      true,
    );
  });

  it('is true when the columns differ', () => {
    expect(isViewModified(current, layout({ columnVisibility: { b: false } }), reference)).toBe(
      true,
    );
    expect(isViewModified(current, layout({ columnOrder: ['b', 'a', 'c'] }), reference)).toBe(true);
    expect(
      isViewModified(
        current,
        layout({ columnPinning: { left: ['a', 'b'], right: [] } }),
        reference,
      ),
    ).toBe(true);
  });

  it('does not depend on the key order of the visibility map', () => {
    const two = layout({ columnVisibility: { b: false, c: false } });
    const swapped = layout({ columnVisibility: { c: false, b: false } });

    expect(isViewModified(current, swapped, { ...reference, columns: two })).toBe(false);
  });

  it('reads a visible entry as an absent one: only false is meaningful', () => {
    const reset = layout({ columnVisibility: { x: true } });
    const empty: TableViewState = { columns: layout({ columnVisibility: {} }) };

    expect(isViewModified({}, reset, empty)).toBe(false);
    expect(isViewModified({}, layout({ columnVisibility: { x: false } }), empty)).toBe(true);
  });

  it('compares columns only when the reference has them', () => {
    const withoutColumns: TableViewState = { filter: FILTER, sort: '-name' };

    expect(
      isViewModified(current, layout({ columnVisibility: { a: false } }), withoutColumns),
    ).toBe(false);
  });

  describe('against the declared layout («Vista predeterminada»)', () => {
    const declared: TableViewState = { columns: LAYOUT };

    it('is false for no filter, the default sort and the declared columns', () => {
      expect(isViewModified({}, layout(), declared)).toBe(false);
    });

    it('is true when a filter is added', () => {
      expect(isViewModified({ filter: FILTER }, layout(), declared)).toBe(true);
    });

    it('is true when a sort is chosen', () => {
      expect(isViewModified({ sort: 'name' }, layout(), declared)).toBe(true);
    });

    it('is true when a column is hidden', () => {
      expect(
        isViewModified({}, layout({ columnVisibility: { b: false, c: false } }), declared),
      ).toBe(true);
    });
  });
});
