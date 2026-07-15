import type { z } from 'zod';

/**
 * zod v4 drops the `ZodSchema` export (only `ZodType` remains). The PRD (§4.6) names the port
 * signature `completeJson<T>(req, schema: ZodSchema<T>)` literally — this alias keeps that exact
 * name in our public surface while binding to the type zod v4 actually exports.
 */
export type ZodSchema<T> = z.ZodType<T>;

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  cachedTokens?: number;
}

/**
 * Task-oriented request (design D1): the caller names a TASK (the `ai_task_config` key), never a
 * provider or model — those resolve above the transport, from `ai_task_config`, so callers stay
 * decoupled from which provider actually runs a task.
 */
export interface LlmRequest {
  task: string;
  system?: string;
  messages: LlmMessage[];
  promptVersion: string;
  studyRunId?: string;
  maxOutputTokens?: number;
  temperature?: number;
}

export interface LlmResponse {
  text: string;
  usage: LlmUsage;
  /** Provider actually used, after resolution/fallback. */
  providerId: string;
  /** Model actually used, after resolution/fallback. */
  model: string;
  /** Resolved by the middleware; `null` when no `ai_price` row applies (honest missing-data, never a fabricated 0). */
  costUsd: number | null;
  stopReason?: string;
}

export interface LlmJsonResponse<T> extends LlmResponse {
  /** JSON parsed from `text` and validated against the caller's zod schema. */
  data: T;
}

export interface LlmCapabilities {
  jsonMode: boolean;
  webSearch: boolean;
  promptCache: boolean;
  batch: boolean;
}

/**
 * The PRD-normative port (§4.6). The ONLY LLM surface consumers may inject — no consumer may
 * inject a concrete SDK transport. The single implementation wired in `gap-finder.module.ts` is
 * `BudgetedLlmProviderService` (design D4): it is the mandatory accounting/budget middleware, not
 * a passthrough to a provider.
 */
export interface LlmProvider {
  readonly id: string;
  readonly capabilities: LlmCapabilities;
  complete(req: LlmRequest): Promise<LlmResponse>;
  completeJson<T>(req: LlmRequest, schema: ZodSchema<T>): Promise<LlmJsonResponse<T>>;
}

export const GAP_FINDER_LLM_PROVIDER = Symbol('GAP_FINDER_LLM_PROVIDER');
