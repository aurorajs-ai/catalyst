import { GapFinderStudyRunStatusEnum } from '@api/graphql';
import {
  GapFinderGetStudyRunsHandler,
  GapFinderUpdateStudyRunByIdHandler,
} from '@app/gap-finder/study-run';
import { Test } from '@nestjs/testing';
import {
  GapFinderStudyRunJanitorService,
  STALE_RUN_MINUTES,
} from './gap-finder-study-run-janitor.service';

describe('GapFinderStudyRunJanitorService', () => {
  let service: GapFinderStudyRunJanitorService;

  const getStudyRunsHandler = { main: jest.fn() };
  const updateStudyRunByIdHandler = { main: jest.fn() };

  const NOW = new Date('2026-07-14T12:00:00.000Z');

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(NOW);

    const moduleRef = await Test.createTestingModule({
      providers: [
        GapFinderStudyRunJanitorService,
        { provide: GapFinderGetStudyRunsHandler, useValue: getStudyRunsHandler },
        { provide: GapFinderUpdateStudyRunByIdHandler, useValue: updateStudyRunByIdHandler },
      ],
    }).compile();

    service = moduleRef.get(GapFinderStudyRunJanitorService);

    getStudyRunsHandler.main.mockResolvedValue([]);
    updateStudyRunByIdHandler.main.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function minutesAgo(minutes: number): string {
    return new Date(NOW.getTime() - minutes * 60_000).toISOString();
  }

  it('queries only non-terminal, non-deleted runs (QUEUED/RUNNING)', async () => {
    await service.run();

    expect(getStudyRunsHandler.main).toHaveBeenCalledWith({
      where: {
        status: { in: [GapFinderStudyRunStatusEnum.QUEUED, GapFinderStudyRunStatusEnum.RUNNING] },
      },
    });
  });

  it('sweeps a stale RUNNING run to FAILED preserving BR-018 (studyId stays NULL)', async () => {
    getStudyRunsHandler.main.mockResolvedValue([
      {
        id: 'run-1',
        ticker: 'AAPL',
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: 'CALCULATION',
        studyId: null,
        updatedAt: minutesAgo(STALE_RUN_MINUTES + 1),
      },
    ]);

    const result = await service.run();

    expect(updateStudyRunByIdHandler.main).toHaveBeenCalledWith({
      id: 'run-1',
      status: GapFinderStudyRunStatusEnum.FAILED,
      error: 'timeout/crash janitor',
      finishedAt: NOW.toISOString(),
      currentStep: null,
    });
    expect(result).toEqual({ swept: 1 });
  });

  it('sweeps a stale QUEUED run too (crashed before transitioning to RUNNING)', async () => {
    getStudyRunsHandler.main.mockResolvedValue([
      {
        id: 'run-2',
        ticker: 'MSFT',
        status: GapFinderStudyRunStatusEnum.QUEUED,
        currentStep: null,
        studyId: null,
        updatedAt: minutesAgo(STALE_RUN_MINUTES + 5),
      },
    ]);

    const result = await service.run();

    expect(updateStudyRunByIdHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'run-2', status: GapFinderStudyRunStatusEnum.FAILED }),
    );
    expect(result).toEqual({ swept: 1 });
  });

  it('does NOT touch a fresh run within the STALE_RUN_MINUTES window', async () => {
    getStudyRunsHandler.main.mockResolvedValue([
      {
        id: 'run-3',
        ticker: 'GOOG',
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: 'PEERS',
        studyId: null,
        updatedAt: minutesAgo(STALE_RUN_MINUTES - 1),
      },
    ]);

    const result = await service.run();

    expect(updateStudyRunByIdHandler.main).not.toHaveBeenCalled();
    expect(result).toEqual({ swept: 0 });
  });

  it('one failed write does not roll back the others (independent, idempotent per-row)', async () => {
    getStudyRunsHandler.main.mockResolvedValue([
      {
        id: 'run-fail',
        ticker: 'A',
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: null,
        studyId: null,
        updatedAt: minutesAgo(STALE_RUN_MINUTES + 1),
      },
      {
        id: 'run-ok',
        ticker: 'B',
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: null,
        studyId: null,
        updatedAt: minutesAgo(STALE_RUN_MINUTES + 1),
      },
    ]);
    updateStudyRunByIdHandler.main
      .mockRejectedValueOnce(new Error('db hiccup'))
      .mockResolvedValueOnce(undefined);

    const result = await service.run();

    expect(updateStudyRunByIdHandler.main).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ swept: 1 });
  });
});
