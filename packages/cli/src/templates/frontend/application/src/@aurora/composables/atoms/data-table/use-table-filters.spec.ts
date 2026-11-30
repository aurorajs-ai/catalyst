import type { FilterTree } from '../../../components/data-table/types';
import { useTableFilters } from './use-table-filters';

const tree: FilterTree = { and: [{ c: 'name', o: 'contains', v: 'a' }] };
const other: FilterTree = { or: [{ c: 'status', o: 'in', v: ['x', 'y'] }] };

describe('useTableFilters', () => {
  it('starts with no filter', () => {
    expect(useTableFilters().value()).toBeNull();
  });

  it('starts with the given tree', () => {
    expect(useTableFilters(tree).value()).toBe(tree);
  });

  it('replaces the tree and clears it with null', () => {
    const atom = useTableFilters();

    atom.set(tree);
    expect(atom.value()).toBe(tree);

    atom.set(other);
    expect(atom.value()).toBe(other);

    atom.set(null);
    expect(atom.value()).toBeNull();
  });
});
