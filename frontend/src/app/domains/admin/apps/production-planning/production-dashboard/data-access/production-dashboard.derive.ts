import type { QueryStatement } from '@aurora';

export const DASHBOARD_DONE_WINDOW_HOURS = 72;

/**
 * Query DSL constraint for the dashboard's event-list: events of ONE
 * production order position (the operator's selected batch — a deliberate
 * scoping the legacy dashboard's unfiltered global feed lacked, see design
 * adaptation notes) that are either still live (`endAt IS NULL`) or were
 * terminated within the last `DASHBOARD_DONE_WINDOW_HOURS`.
 */
export function buildDashboardEventsConstraint(
  productionOrderPositionId: string,
  now: Date = new Date(),
): QueryStatement {
  const cutoffIso = new Date(now.getTime() - DASHBOARD_DONE_WINDOW_HOURS * 60 * 60 * 1000).toISOString();

  return {
    where: {
      and: [
        { productionOrderPositionId: { eq: productionOrderPositionId } },
        { or: [{ endAt: { isNull: true } }, { endAt: { gte: cutoffIso } }] },
      ],
    },
    relations: { room: true, process: true, equipment: true },
  };
}

export interface DashboardEvent {
  id: string;
  status: string;
  startAt?: string | null;
  endAt?: string | null;
}

/**
 * Two-phase order: live events (`endAt == null`) first, DESC by `startAt`;
 * then terminated events DESC by `endAt`. Unparseable timestamps fall to the
 * bottom of their group. Does not mutate the input.
 */
export function sortDashboardEvents<T extends DashboardEvent>(events: T[]): T[] {
  const time = (value: string | null | undefined): number => {
    if (!value) return -Infinity;
    const ms = new Date(value).getTime();
    return Number.isFinite(ms) ? ms : -Infinity;
  };

  return [...events].sort((a, b) => {
    const aLive = a.endAt == null;
    const bLive = b.endAt == null;
    if (aLive && !bLive) return -1;
    if (!aLive && bLive) return 1;
    if (aLive && bLive) return time(b.startAt) - time(a.startAt);
    return time(b.endAt) - time(a.endAt);
  });
}

/** Map eventId -> elapsed seconds since `startAt`, for every IN_PROGRESS event. Single-timer friendly: call once per tick with a shared `now`. */
export function computeLiveCounters<T extends DashboardEvent>(
  events: T[],
  nowMs: number,
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const event of events) {
    if (event.status !== 'IN_PROGRESS' || !event.startAt) continue;
    const startMs = new Date(event.startAt).getTime();
    if (!Number.isFinite(startMs)) continue;
    result[event.id] = Math.floor((nowMs - startMs) / 1000);
  }
  return result;
}
