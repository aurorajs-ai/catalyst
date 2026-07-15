import { LlmCapabilities, LlmMessage, LlmUsage } from './llm-provider.port';

/**
 * A request already resolved to a concrete provider/model (design D1) — no `task`, no
 * `ai_task_config` lookup. Built by the middleware, consumed ONLY by a transport.
 */
export interface ResolvedLlmRequest {
  model: string;
  system?: string;
  messages: LlmMessage[];
  maxOutputTokens?: number;
  temperature?: number;
  jsonMode: boolean;
}

/**
 * Internal transport port (design D1/D2) — implemented by each SDK-backed adapter
 * (`ai/infrastructure/adapters/{anthropic,openai}/`). No consumer outside the middleware may
 * inject this port; it never reads `ai_task_config` or budget state (single responsibility: pure
 * SDK envelope, usage/error mapping only).
 */
export interface LlmTransport {
  readonly providerId: string;
  readonly capabilities: LlmCapabilities;
  invoke(req: ResolvedLlmRequest): Promise<{
    text: string;
    usage: LlmUsage;
    model: string;
    stopReason?: string;
  }>;
}

export const GAP_FINDER_LLM_TRANSPORT = Symbol('GAP_FINDER_LLM_TRANSPORT');
