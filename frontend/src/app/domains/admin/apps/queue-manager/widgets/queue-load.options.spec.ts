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

interface GaugeOption {
  series: {
    type: string;
    min: number;
    max: number;
    axisLine: { lineStyle: { color: [number, string][] } };
    detail: { formatter: string };
    data: { value: number }[];
  }[];
}

describe('buildQueueLoadGaugeOptions', () => {
  it('reads the worst queue occupancy as a 0-100 value', () => {
    const option = buildQueueLoadGaugeOptions(queue({ occupancy: 0.85 })) as unknown as GaugeOption;
    const [gauge] = option.series;

    expect(gauge.type).toBe('gauge');
    expect(gauge.min).toBe(0);
    expect(gauge.max).toBe(100);
    expect(gauge.data[0].value).toBe(85);
    expect(gauge.detail.formatter).toBe('85%');
  });

  it('colors green up to the 70 % mark and ends in red', () => {
    const option = buildQueueLoadGaugeOptions(queue({})) as unknown as GaugeOption;
    const bands = option.series[0].axisLine.lineStyle.color;

    expect(QUEUE_LOAD_BUSY_THRESHOLD_PERCENT).toBe(70);
    expect(bands[0][0]).toBe(0.7);
    expect(bands[bands.length - 1][0]).toBe(1);
    expect(bands[0][1]).not.toBe(bands[bands.length - 1][1]);
  });

  it('shows an empty gauge when there is no worst queue', () => {
    const option = buildQueueLoadGaugeOptions(null) as unknown as GaugeOption;

    expect(option.series[0].data[0].value).toBe(0);
    expect(option.series[0].detail.formatter).toBe('—');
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
    const option = buildQueueLoadHistoryOptions(history) as unknown as HistoryOption;

    expect(option.series.map((s) => [s.name, s.type])).toEqual([
      ['a', 'line'],
      ['b', 'line'],
    ]);
    expect(option.series[0].data).toEqual([
      ['2026-10-30T09:00:00.000Z', 95],
      ['2026-10-30T10:00:00.000Z', null],
    ]);
  });

  it('draws exactly one 70 % reference line', () => {
    const option = buildQueueLoadHistoryOptions(history) as unknown as HistoryOption;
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
