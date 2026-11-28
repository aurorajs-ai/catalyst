import type { ColumnFilter, FilterLeaf, FilterTree, LabeledColumn } from '../types';

export function toFilterTree(filters: readonly ColumnFilter[]): FilterTree | null {
  if (filters.length === 0) return null;
  return {
    and: filters.map((filter) => ({ c: filter.column, o: filter.operator, v: filter.value })),
  };
}

function isLeaf(node: unknown): node is FilterLeaf {
  return typeof node === 'object' && node !== null && 'c' in node;
}

/**
 * Maps a flat root `and` 1:1 to the filter atom's shape. Any other tree throws: the parser only
 * admits trees the table declared it can apply, so reaching here with one is a wiring bug, and
 * flattening it would silently change the result (an `or` would become an `and`).
 */
export function toColumnFilters(
  tree: FilterTree,
  columns: readonly LabeledColumn[],
): ColumnFilter[] {
  if (!('and' in tree) || !tree.and.every(isLeaf)) {
    throw new Error('Only a flat root "and" group can be shown in the filter list.');
  }

  const labels = new Map(columns.map((column) => [column.key, column.label]));
  return tree.and.map((leaf) => ({
    column: leaf.c,
    columnLabel: labels.get(leaf.c) ?? leaf.c,
    operator: leaf.o,
    value: leaf.v,
  }));
}
