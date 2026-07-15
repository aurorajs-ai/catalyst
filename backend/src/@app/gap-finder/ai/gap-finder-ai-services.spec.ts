import { GapFinderGetAiPricesHandler } from '@app/gap-finder/ai-price';
import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { GapFinderGetAiUsagesHandler, GapFinderCreateAiUsageHandler } from '@app/gap-finder/ai-usage';
import { GapFinderUpdatePeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { BudgetedLlmProviderService } from './application';
import { GAP_FINDER_LLM_PROVIDER, GAP_FINDER_LLM_TRANSPORT } from './domain';
import { GapFinderAiServices } from './index';

/**
 * F6 fix regression guard: `GAP_FINDER_LLM_PROVIDER` must resolve to the SAME singleton instance
 * as `BudgetedLlmProviderService` — `useClass` (the pre-fix binding) would silently instantiate a
 * SECOND, independent instance for the token instead of aliasing it via `useExisting`.
 */
describe('GapFinderAiServices wiring', () => {
  it('binds GAP_FINDER_LLM_PROVIDER to the EXACT SAME instance as BudgetedLlmProviderService (useExisting, not useClass)', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ...GapFinderAiServices,
        { provide: GAP_FINDER_LLM_TRANSPORT, useValue: [] },
        { provide: GapFinderCreateAiUsageHandler, useValue: { main: jest.fn() } },
        { provide: GapFinderGetAiPricesHandler, useValue: { main: jest.fn() } },
        { provide: GapFinderGetAiTaskConfigsHandler, useValue: { main: jest.fn() } },
        { provide: GapFinderGetAiUsagesHandler, useValue: { main: jest.fn() } },
        { provide: GapFinderUpdatePeerGroupByIdHandler, useValue: { main: jest.fn() } },
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: { getKeyValue: jest.fn() } },
        { provide: ConfigService, useValue: { get: jest.fn() } },
      ],
    }).compile();

    const byClass = moduleRef.get(BudgetedLlmProviderService);
    const byToken = moduleRef.get(GAP_FINDER_LLM_PROVIDER);

    expect(byToken).toBe(byClass);
  });
});
