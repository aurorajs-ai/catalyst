import { signal } from '@angular/core';
import type { FilterableColumn, FilterLeaf, FilterNode, RelationFilterSource } from '../types';
import { describeFilterNode, type DescribeFilterContext } from './describe-filter-node';

const TRANSLATIONS: Record<string, string> = {
  Contains: 'contains',
  Equals: 'equals',
  Between: 'between',
  IsOneOf: 'is one of',
  IsNoneOf: 'is none of',
  HasAnyOf: 'has any of',
  And: 'AND',
  Or: 'OR',
  Yes: 'Yes',
  No: 'No',
  'billing.invoice.Status.PAID': 'Paid',
};

const COLUMNS: FilterableColumn[] = [
  { key: 'name', label: 'Name', filter: { type: 'text' }, operators: ['contains', 'equals'] },
  { key: 'amount', label: 'Amount', filter: { type: 'number' }, operators: ['equals', 'between'] },
  { key: 'issuedOn', label: 'Issued', filter: { type: 'date' }, operators: ['between'] },
  { key: 'active', label: 'Active', filter: { type: 'boolean' }, operators: ['equals'] },
  {
    key: 'status',
    label: 'Status',
    filter: {
      type: 'enum',
      options: ['PAID', 'OPEN'],
      i18nPrefix: 'billing.invoice.Status',
    },
    operators: ['in', 'notIn'],
  },
  {
    key: 'legalEntity.name',
    label: 'Legal entity',
    filter: { type: 'relation', field: 'legalEntityId' },
    operators: ['in', 'notIn'],
  },
];

function relationSource(labels: Record<string, string>): RelationFilterSource {
  return {
    options: signal([]),
    loading: signal(false),
    labels: signal(new Map(Object.entries(labels))),
    onSearch: () => undefined,
    onLoadMore: () => undefined,
    loadFirstPage: () => undefined,
    findByIds: () => Promise.resolve(new Set<string>()),
  };
}

function context(overrides: Partial<DescribeFilterContext> = {}): DescribeFilterContext {
  return {
    columns: COLUMNS,
    relationSources: { 'legalEntity.name': relationSource({ 'id-1': 'Acme', 'id-2': 'Globex' }) },
    translator: { translate: (key) => TRANSLATIONS[key] ?? key },
    ...overrides,
  };
}

const describe_ = (node: FilterNode, overrides?: Partial<DescribeFilterContext>) =>
  describeFilterNode(node, context(overrides));

describe('describeFilterNode leaf', () => {
  it('reads column, operator and value', () => {
    expect(describe_({ c: 'name', o: 'contains', v: 'acme' })).toBe('Name contains acme');
  });

  it('falls back to the column id when the column is not in the columns input', () => {
    expect(describe_({ c: 'gone', o: 'equals', v: 'x' })).toBe('gone equals x');
  });

  it('translates enum values through the column i18n prefix, joined by commas', () => {
    expect(describe_({ c: 'status', o: 'in', v: ['PAID', 'OPEN'] })).toBe(
      'Status is one of Paid, OPEN',
    );
  });

  it('shows relation ids as the names the source knows, falling back to the id', () => {
    expect(describe_({ c: 'legalEntity.name', o: 'in', v: ['id-1', 'id-9'] })).toBe(
      'Legal entity is one of Acme, id-9',
    );
  });

  it('throws when a relation column has no entry in relationSources', () => {
    expect(() =>
      describe_({ c: 'legalEntity.name', o: 'notIn', v: ['id-1'] }, { relationSources: {} }),
    ).toThrow('Relation filter on "legalEntity.name" has no entry in relationSources.');
  });

  it('translates boolean values as Yes / No', () => {
    expect(describe_({ c: 'active', o: 'equals', v: 'true' })).toBe('Active equals Yes');
    expect(describe_({ c: 'active', o: 'equals', v: 'false' })).toBe('Active equals No');
  });

  it('writes between as from-to', () => {
    expect(describe_({ c: 'amount', o: 'between', v: ['10', '20'] })).toBe('Amount 10 – 20');
  });

  it('writes an open lower bound as at-most and an open upper bound as at-least', () => {
    expect(describe_({ c: 'amount', o: 'between', v: ['', '20'] })).toBe('Amount ≤ 20');
    expect(describe_({ c: 'issuedOn', o: 'between', v: ['2026-01-01', ''] })).toBe(
      'Issued ≥ 2026-01-01',
    );
  });
});

describe('describeFilterNode group', () => {
  const nameLeaf: FilterLeaf = { c: 'name', o: 'contains', v: 'a' };
  const amountLeaf: FilterLeaf = { c: 'amount', o: 'equals', v: '5' };

  it('summarizes the conditions joined by the group operator, in parentheses', () => {
    expect(describe_({ or: [nameLeaf, amountLeaf] })).toBe('(Name contains a OR Amount equals 5)');
    expect(describe_({ and: [nameLeaf, amountLeaf] })).toBe(
      '(Name contains a AND Amount equals 5)',
    );
  });
});
