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

export interface ToolsAssistantModelInput {
  question: string;
  lang: string;
  sections: ToolsAssistantModelSection[];
  actions: ToolsAssistantModelAction[];
  /** `null` when the question is not asked from an open form. */
  form: ToolsAssistantModelForm | null;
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
