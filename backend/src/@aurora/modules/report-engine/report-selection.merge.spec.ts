import type { ExecuteReportParams, ReportSelection } from './report-cube.types.js';
import { mergeRuntimeIntoSelection } from './report-selection.merge.js';

const storedSelection: ReportSelection = {
  dimensions: ['role'],
  measures: ['total_accounts'],
  filters: [{ id: 'is_active', operator: 'eq', value: { boolean: true } }],
  sort: [{ id: 'total_accounts', desc: true }],
};

describe('mergeRuntimeIntoSelection', () => {
  it('replaces the stored filter with the same id with the runtime filter', () => {
    const runtime: ExecuteReportParams = {
      filters: [{ id: 'is_active', operator: 'eq', value: { boolean: false } }],
    };

    const merged = mergeRuntimeIntoSelection(storedSelection, runtime);

    expect(merged.filters).toEqual([
      { id: 'is_active', operator: 'eq', value: { boolean: false } },
    ]);
  });

  it('keeps stored filters with other ids and appends the runtime filter', () => {
    const stored: ReportSelection = {
      ...storedSelection,
      filters: [{ id: 'is_active', operator: 'eq', value: { boolean: true } }],
    };
    const runtime: ExecuteReportParams = {
      filters: [
        {
          id: 'period',
          operator: 'within',
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ],
    };

    const merged = mergeRuntimeIntoSelection(stored, runtime);

    expect(merged.filters).toEqual(
      expect.arrayContaining([
        { id: 'is_active', operator: 'eq', value: { boolean: true } },
        {
          id: 'period',
          operator: 'within',
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ]),
    );
    expect(merged.filters).toHaveLength(2);
  });

  it('non-empty runtime sort replaces the stored sort entirely', () => {
    const runtime: ExecuteReportParams = { sort: [{ id: 'role', desc: false }] };

    const merged = mergeRuntimeIntoSelection(storedSelection, runtime);

    expect(merged.sort).toEqual([{ id: 'role', desc: false }]);
  });

  it('empty runtime sort keeps the stored sort', () => {
    const runtime: ExecuteReportParams = { sort: [] };

    const merged = mergeRuntimeIntoSelection(storedSelection, runtime);

    expect(merged.sort).toEqual(storedSelection.sort);
  });

  it('absent runtime sort keeps the stored sort', () => {
    const merged = mergeRuntimeIntoSelection(storedSelection, {});

    expect(merged.sort).toEqual(storedSelection.sort);
  });

  it('leaves dimensions and measures untouched', () => {
    const runtime: ExecuteReportParams = {
      filters: [{ id: 'is_active', operator: 'eq', value: { boolean: false } }],
      sort: [{ id: 'role', desc: false }],
    };

    const merged = mergeRuntimeIntoSelection(storedSelection, runtime);

    expect(merged.dimensions).toEqual(storedSelection.dimensions);
    expect(merged.measures).toEqual(storedSelection.measures);
  });

  it('absent runtime filters keeps the stored filters', () => {
    const merged = mergeRuntimeIntoSelection(storedSelection, {});

    expect(merged.filters).toEqual(storedSelection.filters);
  });

  it('runtime filters are added when the stored selection has no filters at all', () => {
    const stored: ReportSelection = { dimensions: ['role'], measures: ['total_accounts'] };
    const runtime: ExecuteReportParams = {
      filters: [{ id: 'is_active', operator: 'eq', value: { boolean: true } }],
    };

    const merged = mergeRuntimeIntoSelection(stored, runtime);

    expect(merged.filters).toEqual([{ id: 'is_active', operator: 'eq', value: { boolean: true } }]);
  });
});
