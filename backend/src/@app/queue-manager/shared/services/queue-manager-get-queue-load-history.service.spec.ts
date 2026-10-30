import { QueueManagerGetQueueLoadHistoryService } from './queue-manager-get-queue-load-history.service.js';

const NOW = new Date('2026-10-30T10:20:00.000Z');

function build(rows: Array<{ queueName: string; at: string; occupancy: number | null }> = []) {
  const repository = { getOccupancyHistory: vi.fn().mockResolvedValue(rows) };
  const service = new QueueManagerGetQueueLoadHistoryService(
    ['alpha', 'beta'],
    repository as never,
  );
  return { service, repository };
}

describe('QueueManagerGetQueueLoadHistoryService', () => {
  // The repository aligns the window to whole periods from `now` (current hour back N x 24 - 1
  // hours, current local day back N - 1 days), so a range never yields a partial first period.
  it.each([
    ['DAY_1', 'HOUR', 1],
    ['DAYS_7', 'HOUR', 7],
    ['DAYS_15', 'DAY', 15],
    ['DAYS_30', 'DAY', 30],
  ])(
    'maps %s to the %s resolution over %i day(s) counted from now',
    async (range, resolution, days) => {
      const { service, repository } = build();

      await service.main(range as never, 'Europe/Madrid', NOW);

      expect(repository.getOccupancyHistory).toHaveBeenCalledWith({
        now: NOW,
        days,
        resolution,
        timezone: 'Europe/Madrid',
      });
    },
  );

  it('groups the points into one series per registered queue, in registry order', async () => {
    const { service } = build([
      { queueName: 'beta', at: '2026-10-30T09:00:00.000Z', occupancy: 0.5 },
      { queueName: 'alpha', at: '2026-10-30T08:00:00.000Z', occupancy: 0.1 },
      { queueName: 'alpha', at: '2026-10-30T09:00:00.000Z', occupancy: null },
    ]);

    const series = await service.main('DAY_1' as never, 'UTC', NOW);

    expect(series).toEqual([
      {
        queueName: 'alpha',
        points: [
          { at: new Date('2026-10-30T08:00:00.000Z'), occupancy: 0.1 },
          { at: new Date('2026-10-30T09:00:00.000Z'), occupancy: null },
        ],
      },
      { queueName: 'beta', points: [{ at: new Date('2026-10-30T09:00:00.000Z'), occupancy: 0.5 }] },
    ]);
  });

  it('returns an empty series for a registered queue with no rows', async () => {
    const { service } = build();

    const series = await service.main('DAY_1' as never, 'UTC', NOW);

    expect(series).toEqual([
      { queueName: 'alpha', points: [] },
      { queueName: 'beta', points: [] },
    ]);
  });

  it('leaves out the rows of a queue that is not registered', async () => {
    const { service } = build([
      { queueName: 'gone', at: '2026-10-30T09:00:00.000Z', occupancy: 1 },
    ]);

    const series = await service.main('DAY_1' as never, 'UTC', NOW);

    expect(series.map((entry) => entry.queueName)).toEqual(['alpha', 'beta']);
  });
});
