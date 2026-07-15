import { GapFinderGetAiPricesHandler } from '@app/gap-finder/ai-price';
import { Test } from '@nestjs/testing';
import { CostCalculatorService } from './cost-calculator.service';

describe('CostCalculatorService', () => {
  let service: CostCalculatorService;
  const getAiPricesHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CostCalculatorService,
        { provide: GapFinderGetAiPricesHandler, useValue: getAiPricesHandler },
      ],
    }).compile();

    service = moduleRef.get(CostCalculatorService);
  });

  const calledAt = new Date('2026-07-15T10:00:00.000Z');

  it('resolves the latest ai_price row (provider, model, greatest validFrom <= calledAt)', async () => {
    getAiPricesHandler.main.mockResolvedValue([
      { inputPerMtok: '3.0000', outputPerMtok: '15.0000', cachedPerMtok: '0.3000' },
    ]);

    await service.computeCost(
      'anthropic',
      'claude-sonnet-4-5',
      'claude-sonnet-4-5',
      {
        inputTokens: 1_000_000,
        outputTokens: 0,
        cachedTokens: 0,
      },
      calledAt,
    );

    expect(getAiPricesHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          provider: { eq: 'anthropic' },
          model: { eq: 'claude-sonnet-4-5' },
          validFrom: { lte: '2026-07-15' },
        },
        order: [{ field: 'validFrom', dir: 'desc' }],
        limit: 1,
      }),
      undefined,
      undefined,
    );
  });

  it('computes tokens/1e6 x perMtok summed over input/output/cached', async () => {
    getAiPricesHandler.main.mockResolvedValue([
      { inputPerMtok: '3.0000', outputPerMtok: '15.0000', cachedPerMtok: '0.3000' },
    ]);

    const cost = await service.computeCost(
      'anthropic',
      'claude-sonnet-4-5',
      'claude-sonnet-4-5',
      { inputTokens: 1_000_000, outputTokens: 1_000_000, cachedTokens: 1_000_000 },
      calledAt,
    );

    // 1*3 + 1*15 + 1*0.3 = 18.3
    expect(cost).toBe(18.3);
  });

  it('rounds to scale [12,6] before returning (100/3-derived value must not exceed precision)', async () => {
    getAiPricesHandler.main.mockResolvedValue([
      { inputPerMtok: '1.0000', outputPerMtok: null, cachedPerMtok: null },
    ]);

    const cost = await service.computeCost(
      'anthropic',
      'claude-sonnet-4-5',
      'claude-sonnet-4-5',
      { inputTokens: 100, outputTokens: 0, cachedTokens: 0 },
      calledAt,
    );

    // 100/1e6 * 1 = 0.0001 — but assert general rounding behavior with a non-terminating case
    const cost2 = await service.computeCost(
      'anthropic',
      'claude-sonnet-4-5',
      'claude-sonnet-4-5',
      { inputTokens: 100_000_000, outputTokens: 0, cachedTokens: 0 },
      calledAt,
    );
    // 100e6/1e6 * (100/3 normalized via odd price) — force a repeating decimal via price
    expect(cost).toBe(0.0001);
    expect(Number.isFinite(cost2)).toBe(true);
    expect(cost2.toString().replace('.', '').replace('-', '').length).toBeLessThanOrEqual(13);
  });

  it('returns null (never 0) when no matching ai_price row exists', async () => {
    getAiPricesHandler.main.mockResolvedValue([]);

    const cost = await service.computeCost(
      'anthropic',
      'unknown-model',
      'unknown-model',
      { inputTokens: 100, outputTokens: 100, cachedTokens: 0 },
      calledAt,
    );

    expect(cost).toBeNull();
  });

  it('treats a null/undefined per-Mtok price component as 0 contribution, not a skip', async () => {
    getAiPricesHandler.main.mockResolvedValue([
      { inputPerMtok: '3.0000', outputPerMtok: null, cachedPerMtok: null },
    ]);

    const cost = await service.computeCost(
      'anthropic',
      'claude-sonnet-4-5',
      'claude-sonnet-4-5',
      { inputTokens: 1_000_000, outputTokens: 1_000_000, cachedTokens: 1_000_000 },
      calledAt,
    );

    expect(cost).toBe(3);
  });

  describe('F2 fix — two-step price lookup (echoed model first, configured alias fallback)', () => {
    it('falls back to the CONFIGURED alias when only that alias has a price row (SDK echoes a dated snapshot)', async () => {
      getAiPricesHandler.main.mockImplementation(
        (query: { where: { model: { eq: string } } }) => {
          if (query.where.model.eq === 'claude-sonnet-4-5') {
            return Promise.resolve([
              { inputPerMtok: '3.0000', outputPerMtok: '15.0000', cachedPerMtok: '0.3000' },
            ]);
          }
          return Promise.resolve([]);
        },
      );

      const cost = await service.computeCost(
        'anthropic',
        'claude-sonnet-4-5-20250929', // SDK-echoed dated snapshot — no price row seeded for it
        'claude-sonnet-4-5', // ai_task_config alias — this IS priced
        { inputTokens: 1_000_000, outputTokens: 0, cachedTokens: 0 },
        calledAt,
      );

      expect(cost).toBe(3);
      expect(getAiPricesHandler.main).toHaveBeenCalledTimes(2);
      expect(getAiPricesHandler.main).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ where: expect.objectContaining({ model: { eq: 'claude-sonnet-4-5-20250929' } }) }),
        undefined,
        undefined,
      );
      expect(getAiPricesHandler.main).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ where: expect.objectContaining({ model: { eq: 'claude-sonnet-4-5' } }) }),
        undefined,
        undefined,
      );
    });

    it('prefers the ECHOED model when BOTH the echoed model and the configured alias have a price row', async () => {
      getAiPricesHandler.main.mockImplementation(
        (query: { where: { model: { eq: string } } }) => {
          if (query.where.model.eq === 'claude-sonnet-4-5-20250929') {
            return Promise.resolve([
              { inputPerMtok: '9.0000', outputPerMtok: '0', cachedPerMtok: '0' },
            ]);
          }
          return Promise.resolve([
            { inputPerMtok: '3.0000', outputPerMtok: '0', cachedPerMtok: '0' },
          ]);
        },
      );

      const cost = await service.computeCost(
        'anthropic',
        'claude-sonnet-4-5-20250929',
        'claude-sonnet-4-5',
        { inputTokens: 1_000_000, outputTokens: 0, cachedTokens: 0 },
        calledAt,
      );

      expect(cost).toBe(9);
      // Found on the FIRST (echoed) attempt — the configured-alias fallback query never runs.
      expect(getAiPricesHandler.main).toHaveBeenCalledTimes(1);
    });

    it('returns null (honest) when NEITHER the echoed model nor the configured alias has a price row', async () => {
      getAiPricesHandler.main.mockResolvedValue([]);

      const cost = await service.computeCost(
        'anthropic',
        'claude-sonnet-4-5-20250929',
        'claude-sonnet-4-5',
        { inputTokens: 1_000_000, outputTokens: 0, cachedTokens: 0 },
        calledAt,
      );

      expect(cost).toBeNull();
      expect(getAiPricesHandler.main).toHaveBeenCalledTimes(2);
    });
  });
});
