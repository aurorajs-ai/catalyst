import type {
  ToolsAgentDocument,
  ToolsAgentMessage,
  ToolsAgentRunError,
  ToolsAgentUsage,
} from '@bridges/tools/agent/index.js';

/** Every configured adapter, as one array. Bound in `@config/tools-agent` (HR-PORTS-001). */
export const TOOLS_AGENT_PROVIDERS = Symbol('TOOLS_AGENT_PROVIDERS');

export interface ToolsAgentProviderCapabilities {
  documents: boolean;
  streaming: boolean;
  deferred: boolean;
  effortLevels: readonly string[];
}

/** What of a version a check looks at. */
export interface ToolsAgentProviderCheckInput {
  model: string;
  effort: string;
  maxTokens: number;
  /** The agent has a document input, so a run can send one. */
  takesDocuments: boolean;
}

export interface ToolsAgentProviderCheck {
  ok: boolean;
  /** What failed and how to fix it. Never holds a credential. */
  message?: string;
  /** Day the provider retires the model, as `YYYY-MM-DD`. */
  modelRetiresAt?: string | null;
  modelWarning?: string | null;
}

/** One call, already rendered: an adapter only writes it in the shape of its provider. */
export interface ToolsAgentProviderRequest {
  model: string;
  effort: string;
  maxTokens: number;
  system: string;
  /** Earlier messages of the conversation, oldest first. */
  history: ToolsAgentMessage[];
  /** Sent before the text of the last user message. */
  documents: Pick<ToolsAgentDocument, 'mediaType' | 'content'>[];
  text: string;
  /** JSON Schema of the answer, with the descriptions. */
  outputSchema: Record<string, unknown>;
}

export interface ToolsAgentProviderAnswer {
  text: string;
  /** The model that answered. */
  model: string;
  usage: ToolsAgentUsage;
}

export type ToolsAgentProviderStreamEvent =
  | { type: 'text-delta'; text: string }
  /** What the provider has reported so far, for a call that does not reach its end. */
  | { type: 'usage'; usage: ToolsAgentUsage; model: string }
  | { type: 'answer'; answer: ToolsAgentProviderAnswer };

/** `FAILED` is final: the deferred call ended and will never give a usable answer. */
export type ToolsAgentProviderDeferredResult =
  | { status: 'PENDING' }
  | { status: 'ANSWERED'; answer: ToolsAgentProviderAnswer }
  | { status: 'FAILED'; error: ToolsAgentRunError };

/**
 * Every failure is a `ToolsAgentRunError` that carries no text of the provider, because a provider
 * may echo the request or the credential. A method the adapter lacks fails with `UNSUPPORTED`.
 */
export interface ToolsAgentProvider {
  /** The name a version gives in `provider`. */
  readonly name: string;
  readonly capabilities: ToolsAgentProviderCapabilities;
  isConfigured(): boolean;
  /** Must not generate an answer, so it spends no tokens. */
  check(version: ToolsAgentProviderCheckInput): Promise<ToolsAgentProviderCheck>;
  generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer>;
  /** `answer` is last. Stopping the iteration cancels the call. */
  stream(request: ToolsAgentProviderRequest): AsyncIterable<ToolsAgentProviderStreamEvent>;
  /** `id` is the run id, for providers that label what they defer. */
  submit(request: ToolsAgentProviderRequest, id: string): Promise<{ reference: string }>;
  /** Throws when the result could not be asked, which can be tried again. */
  collect(reference: string): Promise<ToolsAgentProviderDeferredResult>;
}
