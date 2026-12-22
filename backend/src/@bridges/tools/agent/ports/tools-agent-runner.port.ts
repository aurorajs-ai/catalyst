import type { ToolsAgentDefinition } from './tools-agent-definition.types.js';
import type { ToolsAgentUsage } from './tools-agent-run.error.js';

export const TOOLS_AGENT_RUNNER = Symbol('TOOLS_AGENT_RUNNER');

export interface ToolsAgentRunOptions {
  /** Runs this minor version of the major the definition declares, active or retired. */
  pinnedMinor?: number;
}

export interface ToolsAgentRunVersion {
  id: string;
  /** `<major>.<minor>` */
  number: string;
}

export interface ToolsAgentRunResult<TOutput> {
  output: TOutput;
  /** The model that answered, which may differ from the one the version asks for. */
  model: string;
  version: ToolsAgentRunVersion;
  runId: string;
  usage: ToolsAgentUsage;
}

/** `text-delta` pieces are the raw answer as it is written; `complete` is always last. */
export type ToolsAgentStreamEvent<TOutput> =
  { type: 'text-delta'; text: string } | { type: 'complete'; result: ToolsAgentRunResult<TOutput> };

export interface ToolsAgentDeferredRun {
  /** What `collect` takes. */
  reference: string;
  runId: string;
  version: ToolsAgentRunVersion;
}

export type ToolsAgentCollectResult<TOutput> =
  { status: 'PENDING' } | ({ status: 'COMPLETED' } & ToolsAgentRunResult<TOutput>);

/**
 * Runs the agents. Every method that fails throws a `ToolsAgentRunError`, and every call that
 * reaches a provider leaves one run record.
 */
export interface IToolsAgentRunner {
  run<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): Promise<ToolsAgentRunResult<TOutput>>;

  stream<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): AsyncIterable<ToolsAgentStreamEvent<TOutput>>;

  submit<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): Promise<ToolsAgentDeferredRun>;

  /** Validated and recorded with the version that started the call, whatever is active now. */
  collect<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    reference: string,
  ): Promise<ToolsAgentCollectResult<TOutput>>;

  /**
   * Removes the content of the runs and what was made from it, inside the transaction of the
   * consumer. Version, status, tokens, duration and dates stay.
   */
  eraseRuns(runIds: string[], options: { transaction: unknown }): Promise<void>;
}
