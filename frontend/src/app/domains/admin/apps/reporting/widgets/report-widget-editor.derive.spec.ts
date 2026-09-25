/**
 * Tests for the shared report-widget editor's pure kind-dispatch helpers
 * (tasks.md 4.2/4.3). No Angular, no JIT compiler.
 */
import type { FilterDescriptor, ReportColumnMeta } from '@aurora';
import { describe, expect, it } from 'vitest';
import type { ReportWidgetFilters } from './report-widget-config.types';
import {
  dimensionColumns,
  emptyMappingDraft,
  mappingForKind,
  measureColumns,
  periodableFilterDescriptors,
  pruneMappingDraft,
  prunePeriodFilters,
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

// ── pruneMappingDraft / prunePeriodFilters (SPEC CONFORMITY, reconfigure prune) ─
//
// A reconfigured widget's stored draft can carry columns/filter keys the probed
// report no longer returns/declares (a stale column was dropped from the cube,
// or the report changed). Before this fix these stale selections stayed in the
// draft forever — the validator kept rejecting the draft and Confirm never
// re-enabled, even after the user picked a fresh valid column.

describe('pruneMappingDraft', () => {
  const columns: ReportColumnMeta[] = [
    { key: 'month', role: 'dimension' },
    { key: 'billed', role: 'measure' },
  ];

  it('drops a Value/Table column no longer present in the probed columns', () => {
    const draft = { ...emptyMappingDraft(), columns: ['billed', 'stale'] };
    expect(pruneMappingDraft('value', draft, columns).columns).toEqual(['billed']);
    expect(pruneMappingDraft('table', draft, columns).columns).toEqual(['billed']);
  });

  it('keeps every Value/Table column that is still present', () => {
    const draft = { ...emptyMappingDraft(), columns: ['month', 'billed'] };
    expect(pruneMappingDraft('value', draft, columns).columns).toEqual(['month', 'billed']);
  });

  it('clears Series x when its column is gone, respecting the DIMENSION role', () => {
    const draft = { ...emptyMappingDraft(), x: 'stale' };
    expect(pruneMappingDraft('series', draft, columns).x).toBe('');
  });

  it('clears Series x when the stored key still exists but is no longer a dimension', () => {
    // 'billed' exists in `columns` but as a MEASURE — x must stay a dimension.
    const draft = { ...emptyMappingDraft(), x: 'billed' };
    expect(pruneMappingDraft('series', draft, columns).x).toBe('');
  });

  it('keeps Series x when its column is still a dimension', () => {
    const draft = { ...emptyMappingDraft(), x: 'month' };
    expect(pruneMappingDraft('series', draft, columns).x).toBe('month');
  });

  it('drops a Series y column no longer present or no longer a MEASURE', () => {
    const draft = { ...emptyMappingDraft(), y: ['billed', 'stale', 'month'] };
    // 'month' exists but is a dimension, not a measure — dropped too.
    expect(pruneMappingDraft('series', draft, columns).y).toEqual(['billed']);
  });
});

describe('prunePeriodFilters', () => {
  const descriptors: FilterDescriptor[] = [
    { id: 'createdAt', label: 'Created at', widget: 'dateRange', operators: ['within'] },
  ];

  it('drops a stored filter key the cube no longer declares as periodable', () => {
    const filters: ReportWidgetFilters = {
      createdAt: { mode: 'rolling', amount: 7, unit: 'day' },
      staleKey: { mode: 'rolling', amount: 1, unit: 'day' },
    };
    expect(prunePeriodFilters(filters, descriptors)).toEqual({
      createdAt: { mode: 'rolling', amount: 7, unit: 'day' },
    });
  });

  it('keeps every filter key that is still periodable', () => {
    const filters: ReportWidgetFilters = {
      createdAt: { mode: 'calendar', unit: 'month', offset: 0 },
    };
    expect(prunePeriodFilters(filters, descriptors)).toEqual(filters);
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
