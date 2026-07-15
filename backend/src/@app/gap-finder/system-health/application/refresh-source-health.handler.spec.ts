import { GapFinderSourceHealthcheckService } from '@app/gap-finder/shared/services';
import { GapFinderGetSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Test } from '@nestjs/testing';
import { RefreshSourceHealthHandler } from './refresh-source-health.handler';

describe('RefreshSourceHealthHandler', () => {
  let handler: RefreshSourceHealthHandler;

  const sourceHealthcheckService = { run: jest.fn() };
  const getSourceRegistriesHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        RefreshSourceHealthHandler,
        { provide: GapFinderSourceHealthcheckService, useValue: sourceHealthcheckService },
        { provide: GapFinderGetSourceRegistriesHandler, useValue: getSourceRegistriesHandler },
      ],
    }).compile();

    handler = moduleRef.get(RefreshSourceHealthHandler);

    sourceHealthcheckService.run.mockResolvedValue({
      probed: 2,
      healthy: 2,
      degraded: 0,
      down: 0,
      skippedNoAdapter: 0,
    });
    getSourceRegistriesHandler.main.mockResolvedValue([]);
  });

  it('runs the SAME executor service the cron uses, then re-reads and returns sources[]', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([
      {
        code: 'fmp',
        isActive: true,
        health: 'HEALTHY',
        lastHealthcheck: '2026-07-14T06:00:00.000Z',
        lastLatencyMs: 120,
        capabilities: ['fundamentals'],
      },
    ]);

    const result = await handler.main();

    expect(sourceHealthcheckService.run).toHaveBeenCalledTimes(1);
    expect(getSourceRegistriesHandler.main).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      {
        code: 'fmp',
        isActive: true,
        health: 'HEALTHY',
        lastHealthcheck: '2026-07-14T06:00:00.000Z',
        lastLatencyMs: 120,
        capabilities: ['fundamentals'],
      },
    ]);
  });

  it('re-reads AFTER running the executor (order matters — repaint must reflect the fresh probe)', async () => {
    const callOrder: string[] = [];
    sourceHealthcheckService.run.mockImplementation(async () => {
      callOrder.push('run');
      return { probed: 0, healthy: 0, degraded: 0, down: 0, skippedNoAdapter: 0 };
    });
    getSourceRegistriesHandler.main.mockImplementation(async () => {
      callOrder.push('read');
      return [];
    });

    await handler.main();

    expect(callOrder).toEqual(['run', 'read']);
  });
});
