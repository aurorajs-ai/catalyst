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
  /** Names the user follows to reach the section; empty when it has none. */
  navPath: string[];
  /** Id of the section whose link added this one; `null` for a searched section. */
  linkedFrom: string | null;
}

export interface ToolsAssistantModelAction {
  id: string;
  label: string;
  kind: 'open' | 'create';
  /** Fields the model may fill when it opens this action, with the values each accepts. */
  prefill: { field: string; options: string[] }[];
}

export interface ToolsAssistantModelFormOption {
  value: string;
  label: string;
}

export interface ToolsAssistantModelFormField {
  name: string;
  label: string;
  kind: string;
  options: ToolsAssistantModelFormOption[];
  /** Absent for a masked field. */
  value?: unknown;
  isMasked: boolean;
  /** A disabled field cannot be written: the client drops any write to it. */
  isDisabled: boolean;
  isRequired: boolean;
  isEmpty: boolean;
  errors: string[];
}

/** The form the user has open when asking, as the client reports it. Never stored. */
export interface ToolsAssistantModelForm {
  formId: string;
  mode: string;
  fields: ToolsAssistantModelFormField[];
}

export interface ToolsAssistantModelScreenStatus {
  label: string;
}

export interface ToolsAssistantModelScreenAction {
  label: string;
  available: boolean;
  /** Why the action is not shown; empty when it is. */
  missingConditions: string[];
}

export interface ToolsAssistantModelScreenFact {
  label: string;
  value: string;
}

export interface ToolsAssistantModelScreenRow {
  label: string;
  warnings: string[];
}

export interface ToolsAssistantModelScreenTable {
  label: string;
  /** Rows the table shows; `rows` lists only the ones with warnings. */
  count: number;
  rows: ToolsAssistantModelScreenRow[];
}

/**
 * What the screen the user has open shows, as the client reports it, in a closed vocabulary of five
 * optional sections. Perception only: the model never chooses a screen action. Never stored.
 */
export interface ToolsAssistantModelScreen {
  /** `<bc>.<module>` of the screen. */
  screenId: string;
  status?: ToolsAssistantModelScreenStatus;
  issues?: string[];
  actions?: ToolsAssistantModelScreenAction[];
  facts?: ToolsAssistantModelScreenFact[];
  rows?: ToolsAssistantModelScreenTable[];
}

/** The screen a question is asked from, resolved from its route. */
export interface ToolsAssistantModelOpenScreen {
  /** Route of the sections that document the screen, or the route asked from when none does. */
  route: string;
  /** Title of the screen; `null` when no section sent documents it. */
  title: string | null;
}

export interface ToolsAssistantModelFieldValue {
  field: string;
  value: string;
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

/** How the answer will be received: `voice` is heard, so it is written for the ear. */
export type ToolsAssistantChannel = 'text' | 'voice';

export interface ToolsAssistantModelInput {
  question: string;
  lang: string;
  channel: ToolsAssistantChannel;
  sections: ToolsAssistantModelSection[];
  actions: ToolsAssistantModelAction[];
  /** `null` when the question is not asked from an open form. */
  form: ToolsAssistantModelForm | null;
  /** `null` when the screen the question is asked from publishes no context. */
  screen: ToolsAssistantModelScreen | null;
  /** `null` when the question is sent without a route. */
  openScreen: ToolsAssistantModelOpenScreen | null;
  /** Oldest first; empty for the first question of a conversation. */
  previousTurns: ToolsAssistantModelTurn[];
}

export interface ToolsAssistantModelOutput {
  answer: string;
  coverage: AssistantCoverage;
  citedSectionIds: string[];
  chosenActions: { actionId: string; prefill: ToolsAssistantModelFieldValue[] }[];
  /** Fields of the open form the model asks to write; the handler keeps those the snapshot holds. */
  formWrites: ToolsAssistantModelFieldValue[];
  /** Fields the answer is about, most relevant first; the handler keeps the first the snapshot holds. */
  focusFields: string[];
  usage: ToolsAssistantModelUsage;
  /** Id of the model the provider answered with, which may differ from the one requested. */
  model: string;
  /** Version of the assistant agent that answered, as `<major>.<minor>`. */
  agentVersion: string;
}

/** What a streamed call yields: the decoded `answer` text in order, then the parsed result. */
export type ToolsAssistantModelStreamEvent =
  { type: 'answer-delta'; text: string } | { type: 'complete'; output: ToolsAssistantModelOutput };

/**
 * Neutral port to the model. The handler never sees a provider type: an adapter binds this token at
 * `@config/tools-assistant/` (HR-PORTS-001).
 */
export interface ToolsAssistantModel {
  ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput>;
  /**
   * Same input and same final result as `ask`, with the `answer` text yielded as it is generated.
   * The `answer-delta` pieces joined equal `output.answer`; `complete` is always last.
   */
  askStream(input: ToolsAssistantModelInput): AsyncIterable<ToolsAssistantModelStreamEvent>;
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

/** The monthly token limit of the assistant agent is reached: no provider was called. */
export class ToolsAssistantModelLimitError extends ToolsAssistantModelError {
  constructor(message: string) {
    super(message);
    this.name = 'ToolsAssistantModelLimitError';
  }
}
