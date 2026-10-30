import {
  buildQueueLoadBarsOptions,
  buildQueueLoadGaugeOptions,
  buildQueueLoadHistoryOptions,
  QUEUE_LOAD_BUSY_THRESHOLD_PERCENT,
} from './queue-load.options';
import {
  QUEUE_LOAD_HISTORY_RANGE,
  QUEUE_LOAD_RANGE_OPTIONS,
  type QueueLoad,
  type QueueLoadHistorySeries,
  type QueueLoadStateLabels,
} from './queue-load.types';

const LABELS: QueueLoadStateLabels = {
  RELAXED: 'Holgada',
  BUSY: 'Ocupada',
  SATURATED: 'Saturada',
  NO_WORKERS: 'Sin workers',
};

function queue(overrides: Partial<QueueLoad>): QueueLoad {
  return {
    queueName: 'q',
    measuredAt: '2026-10-30T10:00:00.000Z',
    occupancy: 0.5,
    state: 'RELAXED',
    pending: 0,
    isPendingGrowing: false,
    timeToDrainMs: 0,
    slots: 1,
    hasPossibleRetentionLoss: false,
    ...overrides,
  };
}

interface GaugeSeries {
  type: string;
  min: number;
  max: number;
  progress: { show: boolean; roundCap: boolean; itemStyle: { color: string } };
  axisLine: { roundCap: boolean; lineStyle: { color: [number, string][] } };
  pointer: { show: boolean };
  axisTick: { show: boolean };
  splitLine: { show: boolean };
  axisLabel: { show: boolean };
  detail: { show: boolean };
  data: { value: number }[];
}

function gaugeSeries(worst: QueueLoad | null): GaugeSeries {
  const option = buildQueueLoadGaugeOptions(worst) as unknown as { series: GaugeSeries[] };
  return option.series[0];
}

describe('buildQueueLoadGaugeOptions', () => {
  it('reads the worst queue occupancy as a 0-100 value', () => {
    const gauge = gaugeSeries(queue({ occupancy: 0.85 }));

    expect(gauge.type).toBe('gauge');
    expect(gauge.min).toBe(0);
    expect(gauge.max).toBe(100);
    expect(gauge.data[0].value).toBe(85);
  });

  it('is a single rounded progress arc with no pointer, ticks, split lines or labels', () => {
    const gauge = gaugeSeries(queue({}));

    expect(gauge.progress.show).toBe(true);
    expect(gauge.progress.roundCap).toBe(true);
    expect(gauge.pointer.show).toBe(false);
    expect(gauge.axisTick.show).toBe(false);
    expect(gauge.splitLine.show).toBe(false);
    expect(gauge.axisLabel.show).toBe(false);
    expect(gauge.detail.show).toBe(false);
  });

  it('draws the track in one neutral color, not in bands', () => {
    const track = gaugeSeries(queue({})).axisLine.lineStyle.color;

    expect(track).toHaveLength(1);
    expect(track[0][0]).toBe(1);
  });

  it.each([
    [0.5, '#22c55e'],
    [0.699, '#22c55e'],
    [0.7, '#f59e0b'],
    [0.899, '#f59e0b'],
    [0.9, '#ef4444'],
    [1.2, '#ef4444'],
  ])('colors the whole arc by value: %s -> %s', (occupancy, color) => {
    expect(gaugeSeries(queue({ occupancy })).progress.itemStyle.color).toBe(color);
  });

  it('keeps the 70 threshold constant', () => {
    expect(QUEUE_LOAD_BUSY_THRESHOLD_PERCENT).toBe(70);
  });

  it('shows an empty arc when there is no worst queue', () => {
    expect(gaugeSeries(null).data[0].value).toBe(0);
  });
});

interface BarsOption {
  yAxis: { data: string[] };
  series: { type: string; data: { value: number; label: { formatter: string } }[] }[];
}

describe('buildQueueLoadBarsOptions', () => {
  it('draws one horizontal bar per queue with percent and state', () => {
    const queues = [
      queue({ queueName: 'a', occupancy: 0.4, state: 'RELAXED' }),
      queue({ queueName: 'b', occupancy: 1, state: 'SATURATED' }),
    ];

    const option = buildQueueLoadBarsOptions(queues, LABELS) as unknown as BarsOption;

    expect(option.yAxis.data).toEqual(['a', 'b']);
    expect(option.series[0].type).toBe('bar');
    expect(option.series[0].data.map((d) => d.value)).toEqual([40, 100]);
    expect(option.series[0].data.map((d) => d.label.formatter)).toEqual([
      '40% · Holgada',
      '100% · Saturada',
    ]);
  });

  it('shows "Sin workers" instead of a percentage', () => {
    const queues = [queue({ occupancy: 0.9, state: 'NO_WORKERS' })];

    const option = buildQueueLoadBarsOptions(queues, LABELS) as unknown as BarsOption;

    expect(option.series[0].data[0].label.formatter).toBe('Sin workers');
  });

  it('shows a dash for a queue without snapshots yet', () => {
    const queues = [queue({ occupancy: null, state: null })];

    const option = buildQueueLoadBarsOptions(queues, LABELS) as unknown as BarsOption;

    expect(option.series[0].data[0].value).toBe(0);
    expect(option.series[0].data[0].label.formatter).toBe('—');
  });
});

interface HistoryOption {
  series: {
    name: string;
    type: string;
    data: [string, number | null][];
    markLine?: { data: { yAxis: number }[] };
  }[];
}

describe('buildQueueLoadHistoryOptions', () => {
  const history: QueueLoadHistorySeries[] = [
    {
      queueName: 'a',
      points: [
        { at: '2026-10-30T09:00:00.000Z', occupancy: 0.95 },
        { at: '2026-10-30T10:00:00.000Z', occupancy: null },
      ],
    },
    { queueName: 'b', points: [{ at: '2026-10-30T09:00:00.000Z', occupancy: 0.2 }] },
  ];

  it('draws one line per queue with percent values and gaps for null', () => {
    const option = buildQueueLoadHistoryOptions(
      history,
      QUEUE_LOAD_HISTORY_RANGE.DAY_1,
    ) as unknown as HistoryOption;

    expect(option.series.map((s) => [s.name, s.type])).toEqual([
      ['a', 'line'],
      ['b', 'line'],
    ]);
    expect(option.series[0].data).toEqual([
      ['2026-10-30T09:00:00.000Z', 95],
      ['2026-10-30T10:00:00.000Z', null],
    ]);
  });

  it('reserves the top of the chart for the legend, away from the x-axis labels', () => {
    const option = buildQueueLoadHistoryOptions(
      history,
      QUEUE_LOAD_HISTORY_RANGE.DAY_1,
    ) as unknown as {
      legend: { top?: number; bottom?: number };
      grid: { top: number };
    };

    expect(option.legend.top).toBe(0);
    expect(option.legend.bottom).toBeUndefined();
    expect(option.grid.top).toBeGreaterThanOrEqual(40);
  });

  it('gives every queue line its own hue', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ queueName: `q${i}`, points: [] }));
    const option = buildQueueLoadHistoryOptions(
      many,
      QUEUE_LOAD_HISTORY_RANGE.DAY_1,
    ) as unknown as {
      color: string[];
    };

    expect(option.color.length).toBeGreaterThanOrEqual(9);
    expect(new Set(option.color).size).toBe(option.color.length);
  });

  it.each([
    [QUEUE_LOAD_HISTORY_RANGE.DAY_1, true],
    [QUEUE_LOAD_HISTORY_RANGE.DAYS_7, true],
    [QUEUE_LOAD_HISTORY_RANGE.DAYS_15, false],
    [QUEUE_LOAD_HISTORY_RANGE.DAYS_30, false],
  ])('tooltip for %s shows the hour: %s', (range, showsHour) => {
    const option = buildQueueLoadHistoryOptions(history, range) as unknown as {
      tooltip: { formatter: (params: unknown) => string };
    };
    const at = new Date(2026, 9, 30, 14, 0, 0).getTime();

    const html = option.tooltip.formatter([
      { axisValue: at, marker: '', seriesName: 'a', value: [at, 95] },
    ]);

    const title = html.split('<br/>')[0];

    expect(title.includes(':')).toBe(showsHour);
    expect(html).toContain('a');
    expect(html).toContain('95 %');
  });

  it('draws exactly one 70 % reference line', () => {
    const option = buildQueueLoadHistoryOptions(
      history,
      QUEUE_LOAD_HISTORY_RANGE.DAY_1,
    ) as unknown as HistoryOption;
    const marks = option.series.flatMap((s) => s.markLine?.data ?? []);

    expect(marks).toEqual([{ yAxis: 70 }]);
  });
});

describe('QUEUE_LOAD_RANGE_OPTIONS', () => {
  it('maps every range to its own label key, 1 d to 30 d in order', () => {
    expect(QUEUE_LOAD_RANGE_OPTIONS).toEqual([
      { range: QUEUE_LOAD_HISTORY_RANGE.DAY_1, labelKey: 'queue-manager.load.range.Day1' },
      { range: QUEUE_LOAD_HISTORY_RANGE.DAYS_7, labelKey: 'queue-manager.load.range.Days7' },
      { range: QUEUE_LOAD_HISTORY_RANGE.DAYS_15, labelKey: 'queue-manager.load.range.Days15' },
      { range: QUEUE_LOAD_HISTORY_RANGE.DAYS_30, labelKey: 'queue-manager.load.range.Days30' },
    ]);
  });
});
