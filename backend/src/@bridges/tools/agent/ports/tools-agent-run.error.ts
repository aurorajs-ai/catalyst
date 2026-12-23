export const TOOLS_AGENT_RUN_ERROR_CODE = {
  /** The input does not follow the definition. */
  INVALID_INPUT: 'INVALID_INPUT',
  /** The adapter of the version lacks something the version or the run asks for. */
  UNSUPPORTED: 'UNSUPPORTED',
  /** No version to run: none active, or the pinned one cannot be run. */
  VERSION_NOT_FOUND: 'VERSION_NOT_FOUND',
  /** The agent spent its tokens of the calendar month (UTC). */
  MONTHLY_LIMIT_REACHED: 'MONTHLY_LIMIT_REACHED',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  MISSING_CONFIGURATION: 'MISSING_CONFIGURATION',
  /** The provider rejected the credential or the account. */
  REJECTED_CREDENTIAL: 'REJECTED_CREDENTIAL',
  UNUSABLE_MODEL: 'UNUSABLE_MODEL',
  REQUEST_REJECTED: 'REQUEST_REJECTED',
  /** No answer: network, rate limit or a failure of the provider. */
  PROVIDER_FAILED: 'PROVIDER_FAILED',
  REFUSAL: 'REFUSAL',
  MAX_TOKENS: 'MAX_TOKENS',
  INVALID_ANSWER: 'INVALID_ANSWER',
  /** A deferred call ended without an answer (expired, canceled or errored). */
  DEFERRED_ENDED: 'DEFERRED_ENDED',
  /** No run of this agent holds the reference. */
  UNKNOWN_REFERENCE: 'UNKNOWN_REFERENCE',
  /** Values expected from an answer that do not follow the output shape, or a case that cannot be. */
  INVALID_VALUES: 'INVALID_VALUES',
  /** No run of this agent has the id. */
  UNKNOWN_RUN: 'UNKNOWN_RUN',
  /** Only an answered run has values to compare. */
  RUN_NOT_COMPLETED: 'RUN_NOT_COMPLETED',
  /** A person started to classify the differences of the run, so its final values are settled. */
  RUN_ALREADY_REVIEWED: 'RUN_ALREADY_REVIEWED',
  /** The call answered but its run could not be written. */
  RECORD_FAILED: 'RECORD_FAILED',
} as const;

export type ToolsAgentRunErrorCode =
  (typeof TOOLS_AGENT_RUN_ERROR_CODE)[keyof typeof TOOLS_AGENT_RUN_ERROR_CODE];

const RETRYABLE: readonly ToolsAgentRunErrorCode[] = [
  'PROVIDER_FAILED',
  'DEFERRED_ENDED',
  'UNKNOWN_REFERENCE',
  'RECORD_FAILED',
];

export interface ToolsAgentUsage {
  inputTokens: number;
  outputTokens: number;
}

/**
 * Every failure of a run. The message names paths, variables and statuses, never a value of an
 * input, an answer, a prompt or a document, so a consumer can store or log it.
 */
export class ToolsAgentRunError extends Error {
  readonly isRetryable: boolean;
  /** Set when the provider reported tokens, so the consumer can account for them. */
  readonly usage?: ToolsAgentUsage;
  /** The model that answered, when an answer arrived. */
  readonly model?: string;

  constructor(
    readonly code: ToolsAgentRunErrorCode,
    message: string,
    answered: { usage?: ToolsAgentUsage; model?: string } = {},
  ) {
    super(message);
    this.name = 'ToolsAgentRunError';
    this.isRetryable = RETRYABLE.includes(code);
    this.usage = answered.usage;
    this.model = answered.model;
  }
}
