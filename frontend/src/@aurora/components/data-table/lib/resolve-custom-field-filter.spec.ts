import type { ColumnFilter } from '../types';
import {
  resolveCustomFieldFilter,
  type CustomFieldFilterMeta,
} from './resolve-custom-field-filter';

function lookup(
  entries: Record<string, CustomFieldFilterMeta>,
): ReadonlyMap<string, CustomFieldFilterMeta> {
  return new Map(Object.entries(entries));
}

describe('resolveCustomFieldFilter', () => {
  it('returns a plain/relation ColumnFilter unchanged (regression)', () => {
    const filter: ColumnFilter = {
      column: 'name',
      columnLabel: 'Name',
      operator: 'contains',
      value: 'x',
    };
    expect(resolveCustomFieldFilter(filter, lookup({}))).toBe(filter);
  });

  it('returns the filter unchanged when the synthetic column id is unknown to the lookup (defensive fallback)', () => {
    const filter: ColumnFilter = {
      column: 'customField.unknown-def',
      columnLabel: 'Unknown',
      operator: 'equals',
      value: 'x',
    };
    expect(resolveCustomFieldFilter(filter, lookup({}))).toBe(filter);
  });

  it('resolves a select filter to eq/in on valueOptionId via client-side term resolution', () => {
    const filter: ColumnFilter = {
      column: 'customField.def-1',
      columnLabel: 'Contact method',
      operator: 'contains',
      value: 'mail',
    };
    const result = resolveCustomFieldFilter(
      filter,
      lookup({ 'def-1': { type: 'select', resolveOptionIds: () => ['opt-1'] } }),
    );
    expect(result).toEqual({
      kind: 'customField',
      definitionId: 'def-1',
      valueColumn: 'valueOptionId',
      condition: { in: ['opt-1'] },
    });
  });

  it('resolves a multiselect filter to overlap on valueOptionIds', () => {
    const filter: ColumnFilter = {
      column: 'customField.def-2',
      columnLabel: 'Regions',
      operator: 'contains',
      value: 'eu',
    };
    const result = resolveCustomFieldFilter(
      filter,
      lookup({ 'def-2': { type: 'multiselect', resolveOptionIds: () => ['opt-1', 'opt-2'] } }),
    );
    expect(result).toEqual({
      kind: 'customField',
      definitionId: 'def-2',
      valueColumn: 'valueOptionIds',
      condition: { overlap: ['opt-1', 'opt-2'] },
    });
  });

  it('drops a select/multiselect filter that resolves to no matching option, instead of an always-false condition', () => {
    const filter: ColumnFilter = {
      column: 'customField.def-1',
      columnLabel: 'Contact method',
      operator: 'contains',
      value: 'nope',
    };
    const result = resolveCustomFieldFilter(
      filter,
      lookup({ 'def-1': { type: 'select', resolveOptionIds: () => [] } }),
    );
    expect(result).toBeUndefined();
  });

  it('resolves a text filter through the same iLike/equals mapping as a plain column', () => {
    const filter: ColumnFilter = {
      column: 'customField.def-3',
      columnLabel: 'Nickname',
      operator: 'contains',
      value: 'tag',
    };
    const result = resolveCustomFieldFilter(filter, lookup({ 'def-3': { type: 'text' } }));
    expect(result).toEqual({
      kind: 'customField',
      definitionId: 'def-3',
      valueColumn: 'valueText',
      condition: { iLike: '%tag%' },
    });
  });

  it('coerces a boolean filter value with a strict "true" comparison, never iLike', () => {
    const filter: ColumnFilter = {
      column: 'customField.def-4',
      columnLabel: 'Active',
      operator: 'equals',
      value: 'true',
    };
    const result = resolveCustomFieldFilter(filter, lookup({ 'def-4': { type: 'boolean' } }));
    expect(result).toEqual({
      kind: 'customField',
      definitionId: 'def-4',
      valueColumn: 'valueBoolean',
      condition: { eq: true },
    });
  });

  // add-encrypted-custom-field-type, design.md D4: no synthetic column ever exists for an
  // encrypted definition (mergeCustomFieldColumns filters it out), so this path is unreachable
  // in production — a defensive throw is the fail-closed guard against a caller that
  // constructs the lookup by hand anyway, rather than silently returning a bogus filter.
  it('throws for an encrypted meta — no synthetic column exists for it, so this is an unreachable-by-design caller error', () => {
    const filter: ColumnFilter = {
      column: 'customField.def-enc',
      columnLabel: 'API token',
      operator: 'contains',
      value: 'x',
    };
    expect(() =>
      resolveCustomFieldFilter(filter, lookup({ 'def-enc': { type: 'encrypted' } })),
    ).toThrow();
  });

  it('coerces a number filter value and maps greaterThan/lessThan to gt/lt, never iLike', () => {
    const gt = resolveCustomFieldFilter(
      { column: 'customField.def-5', columnLabel: 'Score', operator: 'greaterThan', value: '10' },
      lookup({ 'def-5': { type: 'number' } }),
    );
    const lt = resolveCustomFieldFilter(
      { column: 'customField.def-5', columnLabel: 'Score', operator: 'lessThan', value: '20' },
      lookup({ 'def-5': { type: 'number' } }),
    );
    expect(gt).toEqual({
      kind: 'customField',
      definitionId: 'def-5',
      valueColumn: 'valueNumber',
      condition: { gt: 10 },
    });
    expect(lt).toEqual({
      kind: 'customField',
      definitionId: 'def-5',
      valueColumn: 'valueNumber',
      condition: { lt: 20 },
    });
  });
});
