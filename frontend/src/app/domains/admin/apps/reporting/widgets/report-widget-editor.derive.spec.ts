/**
 * Tests for the shared report-widget editor's pure kind-dispatch helpers
 * (tasks.md 4.2/4.3). No Angular, no JIT compiler.
 */
import type { FilterDescriptor, ReportColumnMeta } from '@aurora';
import { describe, expect, it } from 'vitest';
import {
  dimensionColumns,
  emptyMappingDraft,
  mappingForKind,
  measureColumns,
  periodableFilterDescriptors,
  seedMappingDraft,
  validateDraftForKind,
} from './report-widget-editor.derive';

const columns: ReportColumnMeta[] = [
  { key: 'month', role: 'dimension' },
  { key: 'billed', role: 'measure' },
  { key: 'orders', role: 'measure' },
];

describe('dimensionColumns / measureColumns', () => {
  it('splits columns by role — a role bug would leak a measure into the dimension list', () => {
    expect(dimensionColumns(columns)).toEqual([{ key: 'month', role: 'dimension' }]);
    expect(measureColumns(columns)).toEqual([
      { key: 'billed', role: 'measure' },
      { key: 'orders', role: 'measure' },
    ]);
  });
});

describe('periodableFilterDescriptors', () => {
  const dateDesc: FilterDescriptor = {
    id: 'createdAt',
    label: 'Created at',
    widget: 'dateRange',
    operators: ['within'],
  };

  it('keeps a declared dateRange descriptor that allows within', () => {
    expect(periodableFilterDescriptors([dateDesc])).toEqual([dateDesc]);
  });

  it('drops a dateRange descriptor that does not allow within', () => {
    const noWithin: FilterDescriptor = { ...dateDesc, id: 'other', operators: ['eq'] };
    expect(periodableFilterDescriptors([noWithin])).toEqual([]);
  });

  it('drops a non-dateRange widget even if it allows within', () => {
    // Cast: today's only ReportFilterWidget value is 'dateRange' — this exercises
    // the discriminant itself, not a value the real type system would ever emit.
    const other = { ...dateDesc, id: 'flag', widget: 'other' } as unknown as FilterDescriptor;
    expect(periodableFilterDescriptors([other])).toEqual([]);
  });
});

describe('mappingForKind', () => {
  it('narrows to the Value shape only', () => {
    const draft = { ...emptyMappingDraft(), columns: ['a'], rowIndex: 2, compare: true };
    expect(mappingForKind('value', draft)).toEqual({ columns: ['a'], rowIndex: 2, compare: true });
  });

  it('narrows to the Series shape only', () => {
    const draft = { ...emptyMappingDraft(), x: 'month', y: ['billed'], chartType: 'bar' as const };
    expect(mappingForKind('series', draft)).toEqual({
      x: 'month',
      y: ['billed'],
      chartType: 'bar',
    });
  });

  it('narrows to the Table shape only', () => {
    const draft = { ...emptyMappingDraft(), columns: ['a', 'b'], limit: 5 };
    expect(mappingForKind('table', draft)).toEqual({ columns: ['a', 'b'], limit: 5 });
  });
});

describe('seedMappingDraft', () => {
  it('seeds Value fields from a stored mapping', () => {
    const draft = seedMappingDraft('value', { columns: ['customer'], rowIndex: 1, compare: true });
    expect(draft.columns).toEqual(['customer']);
    expect(draft.rowIndex).toBe(1);
    expect(draft.compare).toBe(true);
  });

  it('ignores a malformed field and keeps the default instead of trusting it', () => {
    const draft = seedMappingDraft('value', { columns: 'not-an-array', rowIndex: 'nope' });
    expect(draft.columns).toEqual([]);
    expect(draft.rowIndex).toBe(0);
  });

  it('returns all defaults for a non-object mapping', () => {
    expect(seedMappingDraft('table', null)).toEqual(emptyMappingDraft());
  });

  it('seeds Series fields only, leaving Value/Table fields at default', () => {
    const draft = seedMappingDraft('series', {
      x: 'month',
      y: ['billed', 'orders'],
      chartType: 'bar',
    });
    expect(draft.x).toBe('month');
    expect(draft.y).toEqual(['billed', 'orders']);
    expect(draft.chartType).toBe('bar');
    expect(draft.columns).toEqual([]);
  });
});

describe('validateDraftForKind', () => {
  it('dispatches to the Value validator', () => {
    expect(validateDraftForKind('value', null)).toEqual({
      valid: false,
      reasons: expect.arrayContaining(['Configuration must be an object.']),
    });
  });

  it('dispatches to the Series validator (distinct reasons from Value/Table)', () => {
    const result = validateDraftForKind('series', {
      version: 1,
      reportId: 'r1',
      filters: {},
      mapping: {},
    });
    expect(result).toEqual({
      valid: false,
      reasons: expect.arrayContaining(['mapping.x is required.']),
    });
  });

  it('dispatches to the Table validator and accepts a well-formed draft', () => {
    const result = validateDraftForKind('table', {
      version: 1,
      reportId: 'r1',
      filters: {},
      mapping: { columns: ['a'], limit: 10 },
    });
    expect(result).toEqual({ valid: true });
  });
});
