import type { FilterableColumn, FilterGroup, FilterLeaf, FilterNode } from '../types';
import type { GroupOperator } from './parse-working-state';

/** Shape of `FilterLeaf.v` an operator takes: one string, a list, or a `[from, to]` pair. */
export type FilterValueKind = 'single' | 'list' | 'range';

const LIST_OPERATORS: readonly string[] = ['in', 'notIn', 'overlap'];

export function filterValueKind(operator: string): FilterValueKind {
  if (operator === 'between') return 'range';
  return LIST_OPERATORS.includes(operator) ? 'list' : 'single';
}

/** The value of a condition nothing has been typed into: an empty string is an open bound. */
export function emptyFilterValue(operator: string): string | string[] {
  const kind = filterValueKind(operator);
  if (kind === 'range') return ['', ''];
  return kind === 'list' ? [] : '';
}

export function emptyFilterLeaf(column: FilterableColumn): FilterLeaf {
  const operator = column.operators[0];
  return { c: column.key, o: operator, v: emptyFilterValue(operator) };
}

export function isFilterLeaf(node: FilterNode): node is FilterLeaf {
  return 'c' in node;
}

export function groupOperatorOf(group: FilterGroup): GroupOperator {
  return 'and' in group ? 'and' : 'or';
}

export function groupChildrenOf(group: FilterGroup): readonly FilterNode[] {
  return 'and' in group ? group.and : group.or;
}

export function makeFilterGroup(
  operator: GroupOperator,
  children: readonly FilterNode[],
): FilterGroup {
  return operator === 'and' ? { and: children } : { or: children };
}
