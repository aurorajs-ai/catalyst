import { GapFinderSourceRegistryHealthEnum } from '@api/graphql';
import {
  GapFinderGetSourceRegistriesHandler,
  GapFinderUpdateSourceRegistryByIdHandler,
} from '@app/gap-finder/source-registry';
import { FmpAdapter, FredAdapter, HEALTH_STATUS } from '@app/gap-finder/sources';
import { Test } from '@nestjs/testing';
import {
  DEGRADED_LATENCY_MS,
  GapFinderSourceHealthcheckService,
} from './gap-finder-source-healthcheck.service';

function buildSourceRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'row-id',
    code: 'fmp',
    isActive: true,
    health: GapFinderSourceRegistryHealthEnum.UNKNOWN,
    lastHealthcheck: null,
    lastLatencyMs: null,
    ...overrides,
  };
}

describe('GapFinderSourceHealthcheckService', () => {
  let service: GapFinderSourceHealthcheckService;

  const getSourceRegistriesHandler = { main: jest.fn() };
  const updateSourceRegistryByIdHandler = { main: jest.fn() };
  const fmpAdapter = { id: 'fmp', healthcheck: jest.fn() };
  const fredAdapter = { id: 'fred', healthcheck: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        GapFinderSourceHealthcheckService,
        { provide: GapFinderGetSourceRegistriesHandler, useValue: getSourceRegistriesHandler },
        {
          provide: GapFinderUpdateSourceRegistryByIdHandler,
          useValue: updateSourceRegistryByIdHandler,
        },
        { provide: FmpAdapter, useValue: fmpAdapter },
        { provide: FredAdapter, useValue: fredAdapter },
      ],
    }).compile();

    service = moduleRef.get(GapFinderSourceHealthcheckService);

    getSourceRegistriesHandler.main.mockResolvedValue([]);
    updateSourceRegistryByIdHandler.main.mockResolvedValue(undefined);
    fmpAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.HEALTHY);
    fredAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.HEALTHY);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('queries only isActive source_registry rows', async () => {
    await service.run();

    expect(getSourceRegistriesHandler.main).toHaveBeenCalledWith({
      where: { isActive: { eq: true } },
    });
  });

  it('resolves the adapter by code and writes health/lastHealthcheck/lastLatencyMs on HEALTHY', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([buildSourceRow({ code: 'fmp' })]);
    fmpAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.HEALTHY);

    const result = await service.run();

    expect(updateSourceRegistryByIdHandler.main).toHaveBeenCalledTimes(1);
    const [payload] = updateSourceRegistryByIdHandler.main.mock.calls[0];
    expect(payload.id).toBe('row-id');
    expect(payload.health).toBe(GapFinderSourceRegistryHealthEnum.HEALTHY);
    expect(payload.lastHealthcheck).toEqual(expect.any(String));
    expect(typeof payload.lastLatencyMs).toBe('number');
    expect(result).toEqual({ probed: 1, healthy: 1, degraded: 0, down: 0, skippedNoAdapter: 0 });
  });

  it('a source with NO registered adapter is skipped honestly — no write, no fabrication', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([buildSourceRow({ code: 'marketaux' })]);

    const result = await service.run();

    expect(updateSourceRegistryByIdHandler.main).not.toHaveBeenCalled();
    expect(result).toEqual({ probed: 0, healthy: 0, degraded: 0, down: 0, skippedNoAdapter: 1 });
  });

  it('persists lastLatencyMs as null when the final status is DOWN (no sane round-trip)', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([buildSourceRow({ code: 'fmp' })]);
    fmpAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.DOWN);

    await service.run();

    const [payload] = updateSourceRegistryByIdHandler.main.mock.calls[0];
    expect(payload.health).toBe(GapFinderSourceRegistryHealthEnum.DOWN);
    expect(payload.lastLatencyMs).toBeNull();
  });

  it('overlay: a HEALTHY probe slower than DEGRADED_LATENCY_MS is downgraded to DEGRADED', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([buildSourceRow({ code: 'fmp' })]);

    let call = 0;
    jest.spyOn(Date, 'now').mockImplementation(() => {
      call += 1;
      return call === 1 ? 0 : DEGRADED_LATENCY_MS + 500;
    });
    fmpAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.HEALTHY);

    await service.run();

    const [payload] = updateSourceRegistryByIdHandler.main.mock.calls[0];
    expect(payload.health).toBe(GapFinderSourceRegistryHealthEnum.DEGRADED);
    expect(payload.lastLatencyMs).toBe(DEGRADED_LATENCY_MS + 500);
  });

  it('resolves both fmp and fred codes and returns an accurate summary', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([
      buildSourceRow({ id: 'fmp-row', code: 'fmp' }),
      buildSourceRow({ id: 'fred-row', code: 'fred' }),
    ]);
    fmpAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.HEALTHY);
    fredAdapter.healthcheck.mockResolvedValue(HEALTH_STATUS.DEGRADED);

    const result = await service.run();

    expect(result).toEqual({ probed: 2, healthy: 1, degraded: 1, down: 0, skippedNoAdapter: 0 });
  });
});
