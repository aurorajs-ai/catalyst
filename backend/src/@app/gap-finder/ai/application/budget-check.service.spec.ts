import { GapFinderGetAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { BudgetCheckService } from './budget-check.service';

describe('BudgetCheckService', () => {
  let service: BudgetCheckService;
  const keyValueConfig = { getKeyValue: jest.fn() };
  const getAiUsagesHandler = { main: jest.fn() };
  const configService = { get: jest.fn() };
  const now = new Date('2026-07-15T12:00:00.000Z');

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BudgetCheckService,
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
        { provide: GapFinderGetAiUsagesHandler, useValue: getAiUsagesHandler },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = moduleRef.get(BudgetCheckService);
  });

  it('uses the operator-set key-value budget, ignoring env, and bounds the month-to-date read to the current UTC month', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(50);
    configService.get.mockReturnValue('9999');
    getAiUsagesHandler.main.mockResolvedValue([{ costUsd: '10.000000' }, { costUsd: '20.000000' }]);

    const result = await service.checkBudget(now);

    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith('gapFinder.ai.monthlyBudgetUsd');
    expect(getAiUsagesHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { calledAt: { gte: '2026-07-01T00:00:00.000Z', lt: '2026-08-01T00:00:00.000Z' } },
      }),
      undefined,
      undefined,
    );
    expect(result).toEqual({ exceeded: false, monthToDateUsd: 30, budgetUsd: 50 });
  });

  it('falls back to AI_MONTHLY_BUDGET_USD when the key-value is null', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(null);
    configService.get.mockReturnValue('25');
    getAiUsagesHandler.main.mockResolvedValue([{ costUsd: '30.000000' }]);

    const result = await service.checkBudget(now);

    expect(result).toEqual({ exceeded: true, monthToDateUsd: 30, budgetUsd: 25 });
  });

  it('fails open (does not block) and reports budgetUsd: null when neither key-value nor env is configured', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(null);
    configService.get.mockReturnValue('');
    getAiUsagesHandler.main.mockResolvedValue([{ costUsd: '999.000000' }]);

    const result = await service.checkBudget(now);

    expect(result.exceeded).toBe(false);
    expect(result.budgetUsd).toBeNull();
  });

  it('ignores rows with a null costUsd in the month-to-date sum (never counts a fabricated 0)', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(100);
    getAiUsagesHandler.main.mockResolvedValue([{ costUsd: '10.000000' }, { costUsd: null }]);

    const result = await service.checkBudget(now);

    expect(result.monthToDateUsd).toBe(10);
  });

  it('treats month-to-date >= budget as exceeded (boundary inclusive)', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(100);
    getAiUsagesHandler.main.mockResolvedValue([{ costUsd: '100.000000' }]);

    const result = await service.checkBudget(now);

    expect(result.exceeded).toBe(true);
  });
});
