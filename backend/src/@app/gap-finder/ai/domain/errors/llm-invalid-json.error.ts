/**
 * Thrown by `completeJson` when the model's text output is not valid JSON, or fails the caller's
 * zod schema. Raised AFTER `ai_usage` is persisted (design D4/BR-029) — the tokens were consumed
 * regardless of whether the output validated.
 */
export class LlmInvalidJsonError extends Error {
  constructor(
    public readonly task: string,
    public readonly cause?: unknown,
  ) {
    super(`LLM response for task "${task}" is not valid JSON for the expected schema.`);
    this.name = 'LlmInvalidJsonError';
  }
}
