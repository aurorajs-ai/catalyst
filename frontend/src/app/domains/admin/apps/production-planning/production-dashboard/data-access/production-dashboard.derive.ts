import type { QueryStatement } from '@aurora';

export const DASHBOARD_DONE_WINDOW_HOURS = 72;

/**
 * Query DSL constraint for the dashboard's event-list: events of the
 * operator's LIVE production order positions (their ids from the socket —
 * BR-PROD-EVENT-002) that are either still live (`endAt IS NULL`) or were
 * terminated within the last `DASHBOARD_DONE_WINDOW_HOURS`. Precondition:
 * `productionOrderPositionIds` is non-empty — the caller skips the query
 * entirely when the operator has no live positions.
 */
export function buildDashboardEventsConstraint(
  productionOrderPositionIds: readonly string[],
  now: Date = new Date(),
): QueryStatement {
  const cutoffIso = new Date(
    now.getTime() - DASHBOARD_DONE_WINDOW_HOURS * 60 * 60 * 1000,
  ).toISOString();

  return {
    where: {
      and: [
        { productionOrderPositionId: { in: [...productionOrderPositionIds] } },
        { or: [{ endAt: { isNull: true } }, { endAt: { gte: cutoffIso } }] },
      ],
    },
    relations: {
      room: true,
      process: true,
      equipment: true,
      // Nested path for the card's " · <product> · <position code>" suffix
      // (BR-PROD-EVENT-002): event -> position -> header -> product. No field
      // resolver fills `productionOrderPosition` on its own — it MUST be
      // declared here or every event arrives with it `null`.
      productionOrderPosition: {
        relations: {
          productionOrderHeader: {
            relations: { product: true },
          },
        },
      },
    },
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

/** Minimal shape of `event.productionOrderPosition` needed for the card title — duck-typed so it stays testable without the full GraphQL type. */
export interface DashboardEventPosition {
  code?: string | null;
  productionOrderHeader?: { product?: { name?: string | null } | null } | null;
}

/**
 * " · <product name> · <position code>" appended to the process name on
 * every card — each part loaded from the event's OWN position (BR-PROD-EVENT-002),
 * not the globally selected batch. Missing parts are dropped; an unloaded
 * position yields an empty string.
 */
export function formatEventPositionContext(
  position: DashboardEventPosition | null | undefined,
): string {
  return [position?.productionOrderHeader?.product?.name, position?.code]
    .filter((part): part is string => !!part)
    .map((part) => ` · ${part}`)
    .join('');
}
