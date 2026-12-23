import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';

/**
 * A run failure that another attempt of the job cannot fix. A rejected answer is retried although the
 * runner does not call it retryable: a model can answer well the second time.
 */
export function businessPartnerPortalIsFinalAgentFailure(
  error: unknown,
): error is ToolsAgentRunError {
  return (
    error instanceof ToolsAgentRunError && !error.isRetryable && error.code !== 'INVALID_ANSWER'
  );
}
