import type { ToolsAgentDefinition, ToolsAgentDocument } from './tools-agent-definition.types.js';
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

/** A part of the output shape: every field may be left out, at any depth. */
export type ToolsAgentValues<T> = T extends readonly (infer Item)[]
  ? ToolsAgentValues<Item>[]
  : T extends object
    ? { [Key in keyof T]?: ToolsAgentValues<T[Key]> }
    : T;

/** The input a case stores: a document may come with its reference alone. */
export type ToolsAgentCaseInput<TInput> = {
  [Key in keyof TInput]: [NonNullable<TInput[Key]>] extends [ToolsAgentDocument]
    ? Omit<ToolsAgentDocument, 'content'> & { content?: Buffer }
    : TInput[Key];
};

export type ToolsAgentNewCase<TInput, TOutput> = {
  name: string;
  /** A field that is absent is not checked. */
  expectedValues: ToolsAgentValues<TOutput>;
} & (
  | { input: ToolsAgentCaseInput<TInput>; startingData?: never }
  /** What the `prepareInput` of the registration turns into the input, on each battery. */
  | { startingData: unknown; input?: never }
);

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
   * Takes the values a person accepted for a completed run and keeps one pending difference per
   * field where the answer had another. A later call replaces them until a person classifies one.
   * On an erased run it does nothing.
   */
  recordFinal<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    runId: string,
    finalValues: ToolsAgentValues<NoInfer<TOutput>>,
  ): Promise<void>;

  /** Adds a test case to the major version of the definition, and returns its id. */
  createCase<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    testCase: ToolsAgentNewCase<NoInfer<TInput>, NoInfer<TOutput>>,
  ): Promise<string>;

  /**
   * Removes the content of every run that read the document, failed ones included, and what was
   * made from it, and every test case that takes the document, inside the transaction of the
   * consumer. The case, the hyphens and the braces of the reference make no difference. Version, status, tokens, duration and
   * dates stay.
   */
  eraseRuns(documentReference: string, options: { transaction: unknown }): Promise<void>;
}
