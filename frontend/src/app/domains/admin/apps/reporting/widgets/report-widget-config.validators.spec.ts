/**
 * Tests for the three report widgets' config validation (design D7, tasks.md 3.3).
 *
 * Two validation phases, per widget:
 *  1. Structural — render time, before executing: shape + `version`. No `context`.
 *  2. Columns — after execution: mapped columns must exist in the result with the
 *     role the visualization requires. `context.resultColumns` supplied.
 *
 * Plus an editor-only phase that never runs inside the widget itself:
 *  3. Filter descriptors — `context.filterDescriptors` supplied ONLY by the editor.
 */
import { describe, expect, it } from 'vitest';
import type {
  SeriesWidgetConfig,
  TableWidgetConfig,
  ValueWidgetConfig,
} from './report-widget-config.types';
import {
  REPORT_WIDGET_CONFIG_VERSION,
  validateSeriesWidgetConfig,
  validateTableWidgetConfig,
  validateValueWidgetConfig,
} from './report-widget-config.validators';

function baseValueConfig(): ValueWidgetConfig {
  return {
    version: REPORT_WIDGET_CONFIG_VERSION,
    reportId: 'report-1',
    filters: {},
    mapping: { columns: ['customer', 'billed'], rowIndex: 0, compare: false },
  };
}

function baseSeriesConfig(): SeriesWidgetConfig {
  return {
    version: REPORT_WIDGET_CONFIG_VERSION,
    reportId: 'report-1',
    filters: {},
    mapping: { x: 'month', y: ['billed', 'orders'], chartType: 'bar' },
  };
}

function baseTableConfig(): TableWidgetConfig {
  return {
    version: REPORT_WIDGET_CONFIG_VERSION,
    reportId: 'report-1',
    filters: {},
    mapping: { columns: ['customer', 'billed'], limit: 5 },
  };
}

// ---------------------------------------------------------------------------
// Structural validation (shared shape: version, reportId, filters)
// ---------------------------------------------------------------------------

describe('validateValueWidgetConfig — structural', () => {
  it('accepts a well-formed config', () => {
    expect(validateValueWidgetConfig(baseValueConfig())).toEqual({ valid: true });
  });

  it('rejects a wrong version', () => {
    const config = { ...baseValueConfig(), version: REPORT_WIDGET_CONFIG_VERSION + 1 };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a missing version', () => {
    const { version: _version, ...rest } = baseValueConfig();
    const result = validateValueWidgetConfig(rest);
    expect(result.valid).toBe(false);
  });

  it('rejects a missing reportId', () => {
    const config = { ...baseValueConfig(), reportId: '' };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a malformed period (unknown mode)', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'fixed', from: '2026-01-01' } },
    };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a malformed period (rolling amount is not a positive integer)', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 0, unit: 'day' } },
    };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a malformed period (calendar offset outside 0 / -1)', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'calendar', unit: 'month', offset: -2 } },
    };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a malformed period (unknown unit)', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 1, unit: 'decade' } },
    };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('accepts a well-formed filter period', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'calendar', unit: 'month', offset: -1 } },
    };
    expect(validateValueWidgetConfig(config)).toEqual({ valid: true });
  });
});

describe('validateValueWidgetConfig — mapping-specific structural checks', () => {
  it('rejects an empty column list', () => {
    const config = { ...baseValueConfig(), mapping: { ...baseValueConfig().mapping, columns: [] } };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a negative row index', () => {
    const config = {
      ...baseValueConfig(),
      mapping: { ...baseValueConfig().mapping, rowIndex: -1 },
    };
    const result = validateValueWidgetConfig(config);
    expect(result.valid).toBe(false);
  });
});

describe('validateTableWidgetConfig — mapping-specific structural checks', () => {
  it('rejects an empty column list', () => {
    const config = { ...baseTableConfig(), mapping: { ...baseTableConfig().mapping, columns: [] } };
    const result = validateTableWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a limit below 1', () => {
    const config = { ...baseTableConfig(), mapping: { ...baseTableConfig().mapping, limit: 0 } };
    const result = validateTableWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a limit above 50', () => {
    const config = { ...baseTableConfig(), mapping: { ...baseTableConfig().mapping, limit: 51 } };
    const result = validateTableWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('accepts the limit boundaries 1 and 50', () => {
    const low = { ...baseTableConfig(), mapping: { ...baseTableConfig().mapping, limit: 1 } };
    const high = { ...baseTableConfig(), mapping: { ...baseTableConfig().mapping, limit: 50 } };
    expect(validateTableWidgetConfig(low)).toEqual({ valid: true });
    expect(validateTableWidgetConfig(high)).toEqual({ valid: true });
  });
});

describe('validateSeriesWidgetConfig — mapping-specific structural checks', () => {
  it('rejects an empty Y column list', () => {
    const config = { ...baseSeriesConfig(), mapping: { ...baseSeriesConfig().mapping, y: [] } };
    const result = validateSeriesWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects a missing X column', () => {
    const config = { ...baseSeriesConfig(), mapping: { ...baseSeriesConfig().mapping, x: '' } };
    const result = validateSeriesWidgetConfig(config);
    expect(result.valid).toBe(false);
  });

  it('rejects an invalid chart type', () => {
    const config = {
      ...baseSeriesConfig(),
      mapping: { ...baseSeriesConfig().mapping, chartType: 'pie' },
    };
    const result = validateSeriesWidgetConfig(config);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Column validation (after execution)
// ---------------------------------------------------------------------------

describe('validateValueWidgetConfig — columns after execution', () => {
  it('rejects a mapped column absent from the result', () => {
    const result = validateValueWidgetConfig(baseValueConfig(), {
      resultColumns: [{ key: 'customer', role: 'dimension' }],
    });
    // 'billed' is mapped but missing from resultColumns.
    expect(result.valid).toBe(false);
  });

  it('accepts when every mapped column is present, of either role', () => {
    const result = validateValueWidgetConfig(baseValueConfig(), {
      resultColumns: [
        { key: 'customer', role: 'dimension' },
        { key: 'billed', role: 'measure' },
      ],
    });
    expect(result).toEqual({ valid: true });
  });
});

describe('validateTableWidgetConfig — columns after execution', () => {
  it('rejects a mapped column absent from the result', () => {
    const result = validateTableWidgetConfig(baseTableConfig(), {
      resultColumns: [{ key: 'customer', role: 'dimension' }],
    });
    expect(result.valid).toBe(false);
  });
});

describe('validateSeriesWidgetConfig — columns after execution (role-aware)', () => {
  it('rejects when X is not a dimension column', () => {
    const result = validateSeriesWidgetConfig(baseSeriesConfig(), {
      resultColumns: [
        { key: 'month', role: 'measure' }, // wrong role
        { key: 'billed', role: 'measure' },
        { key: 'orders', role: 'measure' },
      ],
    });
    expect(result.valid).toBe(false);
  });

  it('rejects when a Y column is not a measure column', () => {
    const result = validateSeriesWidgetConfig(baseSeriesConfig(), {
      resultColumns: [
        { key: 'month', role: 'dimension' },
        { key: 'billed', role: 'dimension' }, // wrong role
        { key: 'orders', role: 'measure' },
      ],
    });
    expect(result.valid).toBe(false);
  });

  it('rejects when a Y column is entirely absent from the result', () => {
    const result = validateSeriesWidgetConfig(baseSeriesConfig(), {
      resultColumns: [
        { key: 'month', role: 'dimension' },
        { key: 'billed', role: 'measure' },
      ],
    });
    // 'orders' (mapped as Y) is missing.
    expect(result.valid).toBe(false);
  });

  it('accepts X as a dimension and every Y as a measure', () => {
    const result = validateSeriesWidgetConfig(baseSeriesConfig(), {
      resultColumns: [
        { key: 'month', role: 'dimension' },
        { key: 'billed', role: 'measure' },
        { key: 'orders', role: 'measure' },
      ],
    });
    expect(result).toEqual({ valid: true });
  });
});

// ---------------------------------------------------------------------------
// Editor-only: filter key must be a declared `dateRange` descriptor with `within`
// ---------------------------------------------------------------------------

describe('validateValueWidgetConfig — editor-only filter descriptor check', () => {
  it('is skipped when the editor supplies no filterDescriptors (the widget never fetches them)', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 7, unit: 'day' } },
    };
    // No context at all: structural-only call, as the widget makes before executing.
    expect(validateValueWidgetConfig(config)).toEqual({ valid: true });
  });

  it('rejects a filter key with no matching declared descriptor', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 7, unit: 'day' } },
    };
    const result = validateValueWidgetConfig(config, { filterDescriptors: [] });
    expect(result.valid).toBe(false);
  });

  it('rejects a filter key declared with the wrong widget', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 7, unit: 'day' } },
    };
    const result = validateValueWidgetConfig(config, {
      filterDescriptors: [
        { id: 'createdAt', label: 'Created at', widget: 'text', operators: ['within'] },
      ],
    });
    expect(result.valid).toBe(false);
  });

  it('rejects a filter key declared without the `within` operator', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 7, unit: 'day' } },
    };
    const result = validateValueWidgetConfig(config, {
      filterDescriptors: [
        { id: 'createdAt', label: 'Created at', widget: 'dateRange', operators: ['eq'] },
      ],
    });
    expect(result.valid).toBe(false);
  });

  it('accepts a filter key declared as a dateRange descriptor with within', () => {
    const config = {
      ...baseValueConfig(),
      filters: { createdAt: { mode: 'rolling', amount: 7, unit: 'day' } },
    };
    const result = validateValueWidgetConfig(config, {
      filterDescriptors: [
        { id: 'createdAt', label: 'Created at', widget: 'dateRange', operators: ['within'] },
      ],
    });
    expect(result).toEqual({ valid: true });
  });
});

// ---------------------------------------------------------------------------
// Non-object / garbage input
// ---------------------------------------------------------------------------

describe('validateValueWidgetConfig — garbage input', () => {
  it('rejects null', () => {
    expect(validateValueWidgetConfig(null).valid).toBe(false);
  });

  it('rejects a non-object', () => {
    expect(validateValueWidgetConfig('nope').valid).toBe(false);
  });
});
