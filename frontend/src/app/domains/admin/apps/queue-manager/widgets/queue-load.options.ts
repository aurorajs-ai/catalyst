import type { EChartsCoreOption } from 'echarts/core';
import { NO_VALUE_TEXT, sortQueuesByLoad, toPercent } from './queue-load.derive';
import {
  QUEUE_LOAD_HISTORY_RANGE,
  QUEUE_LOAD_STATE,
  type QueueLoad,
  type QueueLoadHistoryRange,
  type QueueLoadHistorySeries,
  type QueueLoadState,
  type QueueLoadStateLabels,
} from './queue-load.types';

/** Mirrors the backend `QUEUE_LOAD_BUSY_THRESHOLD` (0.7), the scaling point. */
export const QUEUE_LOAD_BUSY_THRESHOLD_PERCENT = 70;

/** From here the mean wait is ~9x the service time: the red zone of the gauge. */
const GAUGE_SATURATED_FROM_PERCENT = 90;

const STATE_COLOR: Record<QueueLoadState, string> = {
  RELAXED: '#22c55e',
  BUSY: '#f59e0b',
  SATURATED: '#ef4444',
  NO_WORKERS: '#94a3b8',
};

const GAUGE_TRACK_COLOR = '#e5e7eb';
const GAUGE_ARC_WIDTH = 12;

function gaugeArcColor(percent: number): string {
  if (percent >= GAUGE_SATURATED_FROM_PERCENT) {
    return STATE_COLOR.SATURATED;
  }
  if (percent >= QUEUE_LOAD_BUSY_THRESHOLD_PERCENT) {
    return STATE_COLOR.BUSY;
  }
  return STATE_COLOR.RELAXED;
}

/** Minimal ring: the percentage text is rendered by the widget, themed, over the arc. */
export function buildQueueLoadGaugeOptions(worst: QueueLoad | null): EChartsCoreOption {
  const percent = worst?.occupancy != null ? toPercent(worst.occupancy) : 0;
  return {
    series: [
      {
        type: 'gauge',
        min: 0,
        max: 100,
        startAngle: 210,
        endAngle: -30,
        radius: '95%',
        progress: {
          show: true,
          roundCap: true,
          width: GAUGE_ARC_WIDTH,
          itemStyle: { color: gaugeArcColor(percent) },
        },
        axisLine: {
          roundCap: true,
          lineStyle: { width: GAUGE_ARC_WIDTH, color: [[1, GAUGE_TRACK_COLOR]] },
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        detail: { show: false },
        data: [{ value: percent }],
      },
    ],
  } as EChartsCoreOption;
}

function barLabel(queue: QueueLoad, labels: QueueLoadStateLabels): string {
  if (queue.state === QUEUE_LOAD_STATE.NO_WORKERS) {
    return labels.NO_WORKERS;
  }
  if (queue.occupancy === null || queue.state === null) {
    return NO_VALUE_TEXT;
  }
  return `${toPercent(queue.occupancy)}% · ${labels[queue.state]}`;
}

export function buildQueueLoadBarsOptions(
  queues: QueueLoad[],
  labels: QueueLoadStateLabels,
): EChartsCoreOption {
  const sorted = sortQueuesByLoad(queues);
  return {
    grid: { left: 8, right: 130, top: 0, bottom: 0, containLabel: true },
    xAxis: { type: 'value', min: 0, max: 100, show: false },
    yAxis: { type: 'category', inverse: true, data: sorted.map((q) => q.queueName) },
    series: [
      {
        type: 'bar',
        barMaxWidth: 14,
        data: sorted.map((queue) => ({
          value: queue.occupancy === null ? 0 : toPercent(queue.occupancy),
          itemStyle: {
            color: queue.state === null ? STATE_COLOR.NO_WORKERS : STATE_COLOR[queue.state],
          },
          label: { show: true, position: 'right', formatter: barLabel(queue, labels) },
        })),
      },
    ],
  } as EChartsCoreOption;
}

/**
 * One distinct hue per queue (the theme palette has 5 near-identical blues; 9 queues are
 * registered). Mid-tone so it reads on both the light and the dark theme.
 */
const HISTORY_SERIES_COLORS = [
  '#3b82f6',
  '#f97316',
  '#10b981',
  '#a855f7',
  '#eab308',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
  '#ef4444',
];

/** The 15 d and 30 d ranges plot one point per day, so an hour would be misleading. */
const DAILY_RANGES: QueueLoadHistoryRange[] = [
  QUEUE_LOAD_HISTORY_RANGE.DAYS_15,
  QUEUE_LOAD_HISTORY_RANGE.DAYS_30,
];

interface HistoryTooltipItem {
  axisValue: number;
  marker: string;
  seriesName: string;
  value: [string, number | null];
}

export function buildQueueLoadHistoryOptions(
  history: QueueLoadHistorySeries[],
  range: QueueLoadHistoryRange,
): EChartsCoreOption {
  const isDaily = DAILY_RANGES.includes(range);
  return {
    color: HISTORY_SERIES_COLORS,
    tooltip: {
      trigger: 'axis',
      formatter: (params: HistoryTooltipItem[]) => {
        const at = new Date(params[0].axisValue);
        const title = isDaily ? at.toLocaleDateString() : at.toLocaleString();
        const rows = params.map(
          (item) =>
            `${item.marker}${item.seriesName}: ${item.value[1] === null ? NO_VALUE_TEXT : `${item.value[1]} %`}`,
        );
        return [title, ...rows].join('<br/>');
      },
    },
    // The legend owns the top band; `grid.top` reserves it so it never meets the x-axis labels.
    legend: { type: 'scroll', top: 0 },
    grid: { left: 8, right: 16, top: 48, bottom: 8, containLabel: true },
    xAxis: { type: 'time' },
    yAxis: {
      type: 'value',
      min: 0,
      max: (range: { max: number }) => Math.max(100, range.max),
      axisLabel: { formatter: '{value} %' },
    },
    series: history.map((series, index) => ({
      name: series.queueName,
      type: 'line',
      showSymbol: false,
      data: series.points.map((point) => [
        point.at,
        point.occupancy === null ? null : toPercent(point.occupancy),
      ]),
      // One reference line for the whole chart, carried by the first series.
      ...(index === 0
        ? {
            markLine: {
              silent: true,
              symbol: 'none',
              lineStyle: { type: 'dashed' },
              label: { formatter: `${QUEUE_LOAD_BUSY_THRESHOLD_PERCENT} %` },
              data: [{ yAxis: QUEUE_LOAD_BUSY_THRESHOLD_PERCENT }],
            },
          }
        : {}),
    })),
  } as EChartsCoreOption;
}
