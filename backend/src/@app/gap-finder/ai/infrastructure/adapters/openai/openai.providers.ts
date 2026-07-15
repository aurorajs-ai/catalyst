import { Provider } from '@nestjs/common';
import { openaiClientProvider } from './openai-client.provider';
import { OpenAiLlmTransport } from './openai-llm.transport';

/** Registration (design D3) — see `anthropic.providers.ts` for the full rationale. */
export const OpenAiProviders: Provider[] = [openaiClientProvider, OpenAiLlmTransport];
