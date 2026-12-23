import type { ToolsAgentInputFields } from '@app/tools/agent/shared/functions/index.js';

export interface ToolsAgentDocument {
  mediaType: string;
  content: Buffer;
  /** What a run stores instead of the content, so the consumer can read the document again. */
  reference?: string | null;
}

export interface ToolsAgentMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ToolsAgentComparator {
  compare: 'exact' | 'number' | 'date' | 'text' | 'containsAll' | 'none';
  tolerance?: number;
}

/** The content of version `.0` of a major version. A person changes it in later versions. */
export interface ToolsAgentContent {
  provider: string;
  model: string;
  effort: string;
  maxTokens: number;
  systemPrompt: string;
  messageTemplate: string;
  /** Output field descriptions, by field path. */
  descriptions: Record<string, string>;
}

/**
 * An agent declared in `blueprint/<bc>/agents/<agent>.agent`, as `catalyst generate back agent`
 * emits it. A field path reads `header.total`, and `lines[].amount` inside a list.
 */
export interface ToolsAgentDefinition<TInput, TOutput> {
  code: string;
  boundedContext: string;
  major: number;
  input: ToolsAgentInputFields;
  /** JSON Schema without descriptions, as text: its key order is the order of the answer. */
  outputSchema: string;
  comparators: {
    fields: Record<string, ToolsAgentComparator>;
    /** The fields that match the items of a list; a list without them is matched by position. */
    listKeys: Record<string, string[]>;
  };
  notStored: { input: string[]; output: string[] };
  shapeHash: string;
  content: ToolsAgentContent;
  /** Never set: it ties the two types to the definition, so that a run can infer them. */
  types?: { input: TInput; output: TOutput };
}
