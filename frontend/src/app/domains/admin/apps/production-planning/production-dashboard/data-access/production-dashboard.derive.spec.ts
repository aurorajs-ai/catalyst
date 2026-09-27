import {
  buildDashboardEventsConstraint,
  computeLiveCounters,
  DASHBOARD_DONE_WINDOW_HOURS,
  formatEventPositionContext,
  sortDashboardEvents,
  type DashboardEvent,
} from './production-dashboard.derive';

function event(overrides: Partial<DashboardEvent>): DashboardEvent {
  return { id: 'e1', status: 'DONE', startAt: null, endAt: null, ...overrides };
}

describe('buildDashboardEventsConstraint', () => {
  it('should scope the query to the given production order position ids with an IN clause', () => {
    const constraint = buildDashboardEventsConstraint(
      ['pos-1', 'pos-2'],
      new Date('2026-01-10T12:00:00Z'),
    );
    const andClauses = (constraint.where as { and: unknown[] }).and;
    expect(andClauses[0]).toEqual({ productionOrderPositionId: { in: ['pos-1', 'pos-2'] } });
  });

  it('should scope a single id the same way', () => {
    const constraint = buildDashboardEventsConstraint(['pos-1'], new Date('2026-01-10T12:00:00Z'));
    const andClauses = (constraint.where as { and: unknown[] }).and;
    expect(andClauses[0]).toEqual({ productionOrderPositionId: { in: ['pos-1'] } });
  });

  it('should OR a null endAt (live) with endAt >= cutoff (recently done)', () => {
    const now = new Date('2026-01-10T12:00:00Z');
    const constraint = buildDashboardEventsConstraint(['pos-1', 'pos-2'], now);
    const cutoffIso = new Date(
      now.getTime() - DASHBOARD_DONE_WINDOW_HOURS * 60 * 60 * 1000,
    ).toISOString();

    expect(constraint.where).toEqual({
      and: [
        { productionOrderPositionId: { in: ['pos-1', 'pos-2'] } },
        { or: [{ endAt: { isNull: true } }, { endAt: { gte: cutoffIso } }] },
      ],
    });
  });

  it('should declare the relations needed by the event-list cards, including the nested product path', () => {
    const constraint = buildDashboardEventsConstraint(['pos-1'], new Date());
    expect(constraint.relations).toEqual({
      room: true,
      process: true,
      equipment: true,
      productionOrderPosition: {
        relations: {
          productionOrderHeader: {
            relations: { product: true },
          },
        },
      },
    });
  });
});

describe('formatEventPositionContext', () => {
  it('should join the product name and the position code, each prefixed by " · "', () => {
    const position = {
      code: '2026/0003/1',
      productionOrderHeader: { product: { name: 'SILISOL HD' } },
    };
    expect(formatEventPositionContext(position)).toBe(' · SILISOL HD · 2026/0003/1');
  });

  it('should omit the product name when the header or product is missing', () => {
    expect(formatEventPositionContext({ code: '2026/0003/1', productionOrderHeader: null })).toBe(
      ' · 2026/0003/1',
    );
  });

  it('should omit the position code when missing', () => {
    const position = {
      code: null,
      productionOrderHeader: { product: { name: 'SILISOL HD' } },
    };
    expect(formatEventPositionContext(position)).toBe(' · SILISOL HD');
  });

  it('should return an empty string when the position has not loaded', () => {
    expect(formatEventPositionContext(null)).toBe('');
    expect(formatEventPositionContext(undefined)).toBe('');
  });
});

describe('sortDashboardEvents', () => {
  it('should put live events (endAt null) before terminated ones', () => {
    const done = event({ id: 'done', status: 'DONE', endAt: '2026-01-01T00:00:00Z' });
    const live = event({
      id: 'live',
      status: 'IN_PROGRESS',
      startAt: '2026-01-01T00:00:00Z',
      endAt: null,
    });
    expect(sortDashboardEvents([done, live]).map((e) => e.id)).toEqual(['live', 'done']);
  });

  it('should order live events DESC by startAt', () => {
    const older = event({ id: 'older', endAt: null, startAt: '2026-01-01T00:00:00Z' });
    const newer = event({ id: 'newer', endAt: null, startAt: '2026-01-02T00:00:00Z' });
    expect(sortDashboardEvents([older, newer]).map((e) => e.id)).toEqual(['newer', 'older']);
  });

  it('should order terminated events DESC by endAt', () => {
    const older = event({ id: 'older', endAt: '2026-01-01T00:00:00Z' });
    const newer = event({ id: 'newer', endAt: '2026-01-02T00:00:00Z' });
    expect(sortDashboardEvents([older, newer]).map((e) => e.id)).toEqual(['newer', 'older']);
  });

  it('should not mutate the input array', () => {
    const events = [event({ id: 'a' }), event({ id: 'b' })];
    const copy = [...events];
    sortDashboardEvents(events);
    expect(events).toEqual(copy);
  });

  it('should push events with an unparseable timestamp to the bottom of their group', () => {
    const valid = event({ id: 'valid', endAt: null, startAt: '2026-01-01T00:00:00Z' });
    const invalid = event({ id: 'invalid', endAt: null, startAt: 'not-a-date' });
    expect(sortDashboardEvents([invalid, valid]).map((e) => e.id)).toEqual(['valid', 'invalid']);
  });
});

describe('computeLiveCounters', () => {
  it('should compute elapsed seconds since startAt for IN_PROGRESS events', () => {
    const now = new Date('2026-01-01T00:02:05Z').getTime();
    const events = [event({ id: 'e1', status: 'IN_PROGRESS', startAt: '2026-01-01T00:00:00Z' })];
    expect(computeLiveCounters(events, now)).toEqual({ e1: 125 });
  });

  it('should ignore DONE events even if they have a startAt', () => {
    const now = new Date('2026-01-01T01:00:00Z').getTime();
    const events = [event({ id: 'e1', status: 'DONE', startAt: '2026-01-01T00:00:00Z' })];
    expect(computeLiveCounters(events, now)).toEqual({});
  });

  it('should ignore IN_PROGRESS events with no startAt', () => {
    const now = new Date('2026-01-01T01:00:00Z').getTime();
    const events = [event({ id: 'e1', status: 'IN_PROGRESS', startAt: null })];
    expect(computeLiveCounters(events, now)).toEqual({});
  });

  it('should return an empty map for no in-progress events', () => {
    expect(computeLiveCounters([], Date.now())).toEqual({});
  });
});
