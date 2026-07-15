import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Test } from '@nestjs/testing';
import { LlmTaskNotConfiguredError } from '../domain/errors';
import { ResolveTaskConfigService } from './resolve-task-config.service';

describe('ResolveTaskConfigService', () => {
  let service: ResolveTaskConfigService;
  const getAiTaskConfigsHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ResolveTaskConfigService,
        { provide: GapFinderGetAiTaskConfigsHandler, useValue: getAiTaskConfigsHandler },
      ],
    }).compile();

    service = moduleRef.get(ResolveTaskConfigService);
  });

  it('resolves {provider, model, params, fallback} for a known task', async () => {
    getAiTaskConfigsHandler.main.mockResolvedValue([
      {
        task: 'peer-curation',
        provider: 'anthropic',
        model: 'claude-sonnet-4-5',
        params: { temperature: 0.2 },
        fallback: { provider: 'openai', model: 'gpt-5' },
      },
    ]);

    const result = await service.resolve('peer-curation');

    expect(getAiTaskConfigsHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ where: { task: { eq: 'peer-curation' } }, limit: 1 }),
      undefined,
      undefined,
    );
    expect(result).toEqual({
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      params: { temperature: 0.2 },
      fallback: { provider: 'openai', model: 'gpt-5' },
    });
  });

  it('defaults params/fallback to null when the row has none', async () => {
    getAiTaskConfigsHandler.main.mockResolvedValue([
      { task: 'peer-curation', provider: 'anthropic', model: 'claude-sonnet-4-5' },
    ]);

    const result = await service.resolve('peer-curation');

    expect(result.params).toBeNull();
    expect(result.fallback).toBeNull();
  });

  it('throws LlmTaskNotConfiguredError (F6 fix — never mislabels the task as a providerId) when there is no row for the task', async () => {
    getAiTaskConfigsHandler.main.mockResolvedValue([]);

    await expect(service.resolve('unknown-task')).rejects.toThrow(LlmTaskNotConfiguredError);
    await expect(service.resolve('unknown-task')).rejects.toMatchObject({ task: 'unknown-task' });
  });
});
