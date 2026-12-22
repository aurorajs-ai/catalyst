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
}

export interface ToolsAgentProviderCheck {
  ok: boolean;
  /** What failed and how to fix it. Never holds a credential. */
  message?: string;
  /** Day the provider retires the model, as `YYYY-MM-DD`. */
  modelRetiresAt?: string | null;
  modelWarning?: string | null;
}

export interface ToolsAgentProvider {
  /** The name a version gives in `provider`. */
  readonly name: string;
  readonly capabilities: ToolsAgentProviderCapabilities;
  isConfigured(): boolean;
  /** Must not generate an answer, so it spends no tokens. */
  check(version: ToolsAgentProviderCheckInput): Promise<ToolsAgentProviderCheck>;
}
