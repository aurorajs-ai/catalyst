import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';

/** Any failure of a call as a run error. Only the name of a foreign error is kept. */
export function toolsAgentRunError(error: unknown): ToolsAgentRunError {
  return error instanceof ToolsAgentRunError
    ? error
    : new ToolsAgentRunError(
        'PROVIDER_FAILED',
        `The provider call failed (${toolsErrorName(error)})`,
      );
}

/** What can be said of a foreign error: its message may hold the values it was working on. */
export function toolsErrorName(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}
