import type { EChartsCoreOption } from 'echarts/core';
import { NO_VALUE_TEXT, toPercent } from './queue-load.derive';
import {
  QUEUE_LOAD_STATE,
  type QueueLoad,
  type QueueLoadHistorySeries,
  type QueueLoadState,
  type QueueLoadStateLabels,
} from './queue-load.types';

/** Mirrors the backend `QUEUE_LOAD_BUSY_THRESHOLD` (0.7), the scaling point. */
export const QUEUE_LOAD_BUSY_THRESHOLD_PERCENT = 70;

/** Above this the mean wait is ~9x the service time: the red band of the gauge. */
const GAUGE_SATURATED_FROM_PERCENT = 90;

const STATE_COLOR: Record<QueueLoadState, string> = {
  RELAXED: '#22c55e',
  BUSY: '#f59e0b',
  SATURATED: '#ef4444',
  NO_WORKERS: '#94a3b8',
};

const GAUGE_BANDS: [number, string][] = [
  [QUEUE_LOAD_BUSY_THRESHOLD_PERCENT / 100, STATE_COLOR.RELAXED],
  [GAUGE_SATURATED_FROM_PERCENT / 100, STATE_COLOR.BUSY],
  [1, STATE_COLOR.SATURATED],
];

export function buildQueueLoadGaugeOptions(worst: QueueLoad | null): EChartsCoreOption {
  const percent = worst?.occupancy != null ? toPercent(worst.occupancy) : null;
  return {
    series: [
      {
        type: 'gauge',
        min: 0,
        max: 100,
        splitNumber: 10,
        axisLine: { lineStyle: { width: 10, color: GAUGE_BANDS } },
        pointer: { width: 4 },
        axisLabel: { distance: 14, fontSize: 9 },
        detail: {
          fontSize: 18,
          offsetCenter: [0, '70%'],
          formatter: percent === null ? NO_VALUE_TEXT : `${percent}%`,
        },
        data: [{ value: percent ?? 0 }],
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
  return {
    grid: { left: 8, right: 130, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', min: 0, max: 100, show: false },
    yAxis: { type: 'category', inverse: true, data: queues.map((q) => q.queueName) },
    series: [
      {
        type: 'bar',
        barMaxWidth: 14,
        data: queues.map((queue) => ({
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

export function buildQueueLoadHistoryOptions(history: QueueLoadHistorySeries[]): EChartsCoreOption {
  return {
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number | null) => (value === null ? NO_VALUE_TEXT : `${value} %`),
    },
    legend: { type: 'scroll' },
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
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
