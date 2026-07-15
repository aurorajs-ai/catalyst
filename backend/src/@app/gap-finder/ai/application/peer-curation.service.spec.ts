import { GapFinderUpdatePeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { Test } from '@nestjs/testing';
import {
  BudgetExceededError,
  LlmDownError,
  LlmInvalidJsonError,
  LlmRateLimitedError,
  LlmTaskNotConfiguredError,
} from '../domain/errors';
import { GAP_FINDER_LLM_PROVIDER } from '../domain/ports';
import { PeerCurationService } from './peer-curation.service';
import { ResolveTaskConfigService } from './resolve-task-config.service';

describe('PeerCurationService', () => {
  let service: PeerCurationService;
  const llmProvider = {
    id: 'budgeted-llm-provider',
    capabilities: {},
    complete: jest.fn(),
    completeJson: jest.fn(),
  };
  const updatePeerGroupByIdHandler = { main: jest.fn() };
  const resolveTaskConfig = { resolve: jest.fn() };

  const target = { ticker: 'AAPL' };
  const candidates = [
    { peerGroupId: 'pg-1', ticker: 'MSFT' },
    { peerGroupId: 'pg-2', ticker: 'GOOGL' },
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    resolveTaskConfig.resolve.mockResolvedValue({
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      params: null,
      fallback: null,
    });
    const moduleRef = await Test.createTestingModule({
      providers: [
        PeerCurationService,
        { provide: GAP_FINDER_LLM_PROVIDER, useValue: llmProvider },
        { provide: GapFinderUpdatePeerGroupByIdHandler, useValue: updatePeerGroupByIdHandler },
        { provide: ResolveTaskConfigService, useValue: resolveTaskConfig },
      ],
    }).compile();

    service = moduleRef.get(PeerCurationService);
  });

  describe('canCurate (F3 fix — BR-018 honesty probe)', () => {
    it('resolves true when ai_task_config has a row for peer-curation (cheap DB read, no LLM call)', async () => {
      await expect(service.canCurate()).resolves.toBe(true);
      expect(llmProvider.completeJson).not.toHaveBeenCalled();
      expect(llmProvider.complete).not.toHaveBeenCalled();
    });

    it('resolves false (never throws) when there is no ai_task_config row for peer-curation', async () => {
      resolveTaskConfig.resolve.mockRejectedValue(new LlmTaskNotConfiguredError('peer-curation'));

      await expect(service.canCurate()).resolves.toBe(false);
    });

    it('propagates an unexpected (non-LlmDownError) failure instead of masking it as "not configured"', async () => {
      const unexpected = new Error('database connection lost');
      resolveTaskConfig.resolve.mockRejectedValue(unexpected);

      await expect(service.canCurate()).rejects.toThrow(unexpected);
    });
  });

  it('discards a candidate (keep=false): isActive=false + curationReason', async () => {
    llmProvider.completeJson.mockResolvedValue({
      data: [{ ticker: 'MSFT', keep: false, reason: 'different business model' }],
      text: '',
      usage: { inputTokens: 1, outputTokens: 1 },
      providerId: 'anthropic',
      model: 'claude-sonnet-4-5',
      costUsd: 0.001,
    });

    await service.curate(target, candidates, 'run-1');

    expect(updatePeerGroupByIdHandler.main).toHaveBeenCalledWith(
      { id: 'pg-1', isActive: false, curationReason: 'different business model' },
      undefined,
      undefined,
    );
  });

  it('keeps a candidate with comment (keep=true): curationReason only, isActive untouched', async () => {
    llmProvider.completeJson.mockResolvedValue({
      data: [{ ticker: 'GOOGL', keep: true, reason: 'strong comparable' }],
      text: '',
      usage: { inputTokens: 1, outputTokens: 1 },
      providerId: 'anthropic',
      model: 'claude-sonnet-4-5',
      costUsd: 0.001,
    });

    await service.curate(target, candidates, 'run-1');

    expect(updatePeerGroupByIdHandler.main).toHaveBeenCalledWith(
      { id: 'pg-2', curationReason: 'strong comparable' },
      undefined,
      undefined,
    );
  });

  it('ignores a result whose ticker is not in the candidate set (never invents peers)', async () => {
    llmProvider.completeJson.mockResolvedValue({
      data: [{ ticker: 'NVDA', keep: false, reason: 'not a real candidate' }],
      text: '',
      usage: { inputTokens: 1, outputTokens: 1 },
      providerId: 'anthropic',
      model: 'claude-sonnet-4-5',
      costUsd: 0.001,
    });

    await service.curate(target, candidates, 'run-1');

    expect(updatePeerGroupByIdHandler.main).not.toHaveBeenCalled();
  });

  it.each([
    ['LlmDownError', new LlmDownError('anthropic')],
    ['LlmTaskNotConfiguredError', new LlmTaskNotConfiguredError('peer-curation')],
    ['LlmRateLimitedError', new LlmRateLimitedError('anthropic')],
    ['BudgetExceededError', new BudgetExceededError('peer-curation', 100, 100)],
    ['LlmInvalidJsonError', new LlmInvalidJsonError('peer-curation')],
  ])(
    'degrades (no throw, no peer update) when the LLM call fails with %s',
    async (_name, error) => {
      llmProvider.completeJson.mockRejectedValue(error);

      await expect(service.curate(target, candidates, 'run-1')).resolves.toBeUndefined();
      expect(updatePeerGroupByIdHandler.main).not.toHaveBeenCalled();
    },
  );

  it('degrades atomically (F1): a >500-char reason anywhere in the batch fails schema validation and NO candidate is written, not even the ones with a valid reason', async () => {
    const overLongReason = 'x'.repeat(900);
    llmProvider.completeJson.mockImplementation(
      (
        _request: unknown,
        schema: { safeParse: (data: unknown) => { success: boolean; data?: unknown } },
      ) => {
        const rawLlmOutput = [
          { ticker: 'MSFT', keep: false, reason: overLongReason },
          { ticker: 'GOOGL', keep: true, reason: 'strong comparable' },
        ];
        const parsed = schema.safeParse(rawLlmOutput);

        if (!parsed.success) {
          throw new LlmInvalidJsonError('peer-curation');
        }

        return Promise.resolve({
          data: parsed.data,
          text: '',
          usage: { inputTokens: 1, outputTokens: 1 },
          providerId: 'anthropic',
          model: 'claude-sonnet-4-5',
          costUsd: 0.001,
        });
      },
    );

    await expect(service.curate(target, candidates, 'run-1')).resolves.toBeUndefined();
    expect(updatePeerGroupByIdHandler.main).not.toHaveBeenCalled();
  });
});
