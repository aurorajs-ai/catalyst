import { Test } from '@nestjs/testing';
import { GAP_FINDER_LLM_TRANSPORT, LlmTransport } from '../../domain/ports';
import { AnthropicLlmTransport } from './anthropic/anthropic-llm.transport';
import { llmTransportRegistryProviders } from './llm-transport-registry.providers';
import { OpenAiLlmTransport } from './openai/openai-llm.transport';

const fakeAnthropic: LlmTransport = {
  providerId: 'anthropic',
  capabilities: { jsonMode: true, webSearch: false, promptCache: false, batch: false },
  invoke: jest.fn(),
};
const fakeOpenAi: LlmTransport = {
  providerId: 'openai',
  capabilities: { jsonMode: true, webSearch: false, promptCache: false, batch: false },
  invoke: jest.fn(),
};

describe('llmTransportRegistryProviders', () => {
  it('aggregates both transports into the GAP_FINDER_LLM_TRANSPORT array', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ...llmTransportRegistryProviders,
        { provide: AnthropicLlmTransport, useValue: fakeAnthropic },
        { provide: OpenAiLlmTransport, useValue: fakeOpenAi },
      ],
    }).compile();

    const transports = moduleRef.get<LlmTransport[]>(GAP_FINDER_LLM_TRANSPORT);

    expect(transports).toEqual([fakeAnthropic, fakeOpenAi]);
  });
});
