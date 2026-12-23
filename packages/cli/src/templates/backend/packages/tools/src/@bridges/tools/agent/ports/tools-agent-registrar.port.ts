import type { ToolsAgentDefinition, ToolsAgentDocument } from './tools-agent-definition.types.js';

export const TOOLS_AGENT_REGISTRAR = Symbol('TOOLS_AGENT_REGISTRAR');

/** What the battery needs from the consumer, which alone can read its own sources. */
export interface ToolsAgentRegistrationOptions<TInput = unknown, TOutput = unknown> {
  /** Builds the input of a case from the starting data the case stores. */
  prepareInput?: (startingData: unknown) => Promise<TInput>;
  readDocument?: (reference: string) => Promise<ToolsAgentDocument>;
  /**
   * A copy of an answer without the values that must never be stored: what `tools` records, judges
   * and compares. The caller still receives the whole answer. It also receives the values a person
   * accepted and those a case expects, which may be partial.
   */
  // A method, not a property: the registry keeps every registration under `unknown`.
  removeSecrets?(output: TOutput): TOutput | Promise<TOutput>;
}

export interface ToolsAgentRegistration extends ToolsAgentRegistrationOptions {
  definition: ToolsAgentDefinition<unknown, unknown>;
}

export interface IToolsAgentRegistrar {
  /**
   * Declares an agent. Call it in `onModuleInit`: the loader writes what is declared in
   * `onApplicationBootstrap`. Declaring the same agent and major twice is an error.
   */
  register<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    options?: ToolsAgentRegistrationOptions<TInput, TOutput>,
  ): void;
}
