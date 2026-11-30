import { resolveEnumLabel, type EnumLabelTranslator } from '../../../lib/resolve-enum-label';
import type {
  FilterableColumn,
  FilterLeaf,
  FilterNode,
  FilterOperator,
  RelationFilterSource,
} from '../types';
import { groupChildrenOf, groupOperatorOf, isFilterLeaf } from './filter-draft';

/** Global i18n key of each operator label (`public/i18n/{lang}.json`, root scope). */
export const FILTER_OPERATOR_TRANSLATION_KEYS: Readonly<Record<FilterOperator, string>> = {
  contains: 'Contains',
  equals: 'Equals',
  startsWith: 'StartsWith',
  endsWith: 'EndsWith',
  greaterThan: 'GreaterThan',
  lessThan: 'LessThan',
  between: 'Between',
  in: 'IsOneOf',
  notIn: 'IsNoneOf',
  overlap: 'HasAnyOf',
};

export interface DescribeFilterContext {
  readonly columns: readonly FilterableColumn[];
  readonly relationSources: Readonly<Record<string, RelationFilterSource>>;
  readonly translator: EnumLabelTranslator;
}

function operatorLabel(operator: string, translator: EnumLabelTranslator): string {
  const key = FILTER_OPERATOR_TRANSLATION_KEYS[operator as FilterOperator];
  return key === undefined ? operator : translator.translate(key);
}

function describeValue(
  leaf: FilterLeaf,
  column: FilterableColumn | undefined,
  context: DescribeFilterContext,
): string {
  const values = typeof leaf.v === 'string' ? [leaf.v] : leaf.v;
  const filter = column?.filter;

  if (filter?.type === 'enum' || filter?.type === 'enumArray') {
    return values
      .map((value) => resolveEnumLabel(context.translator, filter.i18nPrefix, value))
      .join(', ');
  }
  if (filter?.type === 'relation') {
    const source = context.relationSources[leaf.c];
    if (source === undefined) {
      throw new Error(`Relation filter on "${leaf.c}" has no entry in relationSources.`);
    }
    const labels = source.labels();
    return values.map((id) => labels.get(id) ?? id).join(', ');
  }
  if (filter?.type === 'boolean') {
    return values
      .map((value) => context.translator.translate(value === 'true' ? 'Yes' : 'No'))
      .join(', ');
  }
  return values.join(', ');
}

/** A range reads from-to; an open bound leaves a one-sided comparison. */
function describeRange(from: string, to: string): string {
  if (from !== '' && to !== '') return `${from} – ${to}`;
  return from !== '' ? `≥ ${from}` : `≤ ${to}`;
}

function describeLeaf(leaf: FilterLeaf, context: DescribeFilterContext): string {
  const column = context.columns.find((candidate) => candidate.key === leaf.c);
  const label = column?.label ?? leaf.c;

  if (leaf.o === 'between' && typeof leaf.v !== 'string') {
    return `${label} ${describeRange(leaf.v[0] ?? '', leaf.v[1] ?? '')}`;
  }
  return `${label} ${operatorLabel(leaf.o, context.translator)} ${describeValue(leaf, column, context)}`;
}

/**
 * The text of a chip: a leaf reads `<column> <operator> <value>`, a subgroup its conditions joined
 * by its own operator. Pure on purpose, so the chips are testable without the DOM; the column label
 * comes from `columns` at call time because a restored filter is built before translations load.
 */
export function describeFilterNode(node: FilterNode, context: DescribeFilterContext): string {
  if (isFilterLeaf(node)) return describeLeaf(node, context);

  const joiner = context.translator.translate(groupOperatorOf(node) === 'and' ? 'And' : 'Or');
  return `(${groupChildrenOf(node)
    .map((child) => describeFilterNode(child, context))
    .join(` ${joiner} `)})`;
}
