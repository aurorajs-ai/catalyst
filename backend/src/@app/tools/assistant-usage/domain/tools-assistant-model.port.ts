export const TOOLS_ASSISTANT_MODEL = Symbol('TOOLS_ASSISTANT_MODEL');

export const ASSISTANT_COVERAGE = {
  ANSWERED: 'ANSWERED',
  PARTIAL: 'PARTIAL',
  NOT_FOUND: 'NOT_FOUND',
} as const;

export type AssistantCoverage = (typeof ASSISTANT_COVERAGE)[keyof typeof ASSISTANT_COVERAGE];

export interface ToolsAssistantModelSection {
  id: string;
  title: string;
  text: string;
  /** Title of the screen the section documents; `null` for a common chapter. */
  screen: string | null;
  route: string | null;
  /** Id of the section whose link added this one; `null` for a searched section. */
  linkedFrom: string | null;
}

export interface ToolsAssistantModelAction {
  id: string;
  label: string;
  kind: 'open' | 'create';
}

export interface ToolsAssistantModelUsage {
  inputTokens: number;
  outputTokens: number;
}

/** One earlier exchange of the same conversation, as the user wrote it and the assistant answered. */
export interface ToolsAssistantModelTurn {
  question: string;
  answer: string;
}

export interface ToolsAssistantModelInput {
  question: string;
  lang: string;
  sections: ToolsAssistantModelSection[];
  actions: ToolsAssistantModelAction[];
  /** Oldest first; empty for the first question of a conversation. */
  previousTurns: ToolsAssistantModelTurn[];
}

export interface ToolsAssistantModelOutput {
  answer: string;
  coverage: AssistantCoverage;
  citedSectionIds: string[];
  chosenActions: { actionId: string }[];
  usage: ToolsAssistantModelUsage;
}

/**
 * Neutral port to the model provider. The handler never sees a provider type: an adapter binds this
 * token at `@config/tools-assistant/` (HR-PORTS-001).
 */
export interface ToolsAssistantModel {
  ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput>;
}

/**
 * Any failure of a call. `usage` is set only when the provider already spent tokens (an answer it
 * could not use), so the handler records them; a failure before the provider answered carries none.
 */
export class ToolsAssistantModelError extends Error {
  constructor(
    message: string,
    readonly usage?: ToolsAssistantModelUsage,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ToolsAssistantModelError';
  }
}
