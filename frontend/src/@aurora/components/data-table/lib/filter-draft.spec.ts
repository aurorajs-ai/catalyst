import type { FilterableColumn } from '../types';
import {
  emptyFilterLeaf,
  emptyFilterValue,
  filterValueKind,
  groupChildrenOf,
  groupOperatorOf,
  isFilterLeaf,
  makeFilterGroup,
} from './filter-draft';

const NUMBER_COLUMN: FilterableColumn = {
  key: 'amount',
  label: 'Amount',
  filter: { type: 'number' },
  operators: ['between', 'equals'],
};

describe('filter draft helpers', () => {
  it('classifies the value shape each operator takes', () => {
    expect(filterValueKind('contains')).toBe('single');
    expect(filterValueKind('equals')).toBe('single');
    expect(filterValueKind('in')).toBe('list');
    expect(filterValueKind('notIn')).toBe('list');
    expect(filterValueKind('overlap')).toBe('list');
    expect(filterValueKind('between')).toBe('range');
  });

  it('builds the empty value of each shape: empty string, empty list, open range', () => {
    expect(emptyFilterValue('equals')).toBe('');
    expect(emptyFilterValue('in')).toEqual([]);
    expect(emptyFilterValue('between')).toEqual(['', '']);
  });

  it('builds an empty leaf on the first operator of the column', () => {
    expect(emptyFilterLeaf(NUMBER_COLUMN)).toEqual({ c: 'amount', o: 'between', v: ['', ''] });
  });

  it('reads the operator and children of either group form', () => {
    const leaf = { c: 'a', o: 'equals', v: 'x' };
    expect(groupOperatorOf({ and: [leaf] })).toBe('and');
    expect(groupOperatorOf({ or: [leaf] })).toBe('or');
    expect(groupChildrenOf({ or: [leaf] })).toEqual([leaf]);
  });

  it('builds a group of the given operator and tells leaves from groups', () => {
    const leaf = { c: 'a', o: 'equals', v: 'x' };
    expect(makeFilterGroup('or', [leaf])).toEqual({ or: [leaf] });
    expect(makeFilterGroup('and', [])).toEqual({ and: [] });
    expect(isFilterLeaf(leaf)).toBe(true);
    expect(isFilterLeaf({ and: [] })).toBe(false);
  });
});
