import { ToolsAgentRunError, type ToolsAgentRegistration } from '@bridges/tools/agent/index.js';
import { toolsErrorName } from './tools-agent-run-error.function.js';

/**
 * The value without what the consumer says must never be stored. When it cannot tell, nothing of
 * the value may be written, so this throws.
 */
export async function toolsRemoveAgentSecrets(
  value: unknown,
  registration: ToolsAgentRegistration | undefined,
): Promise<unknown> {
  if (!registration?.removeSecrets) return value;
  try {
    return await registration.removeSecrets(value);
  } catch (error) {
    // Its message may quote what it was removing.
    throw new ToolsAgentRunError(
      'RECORD_FAILED',
      `The secret values could not be removed (${toolsErrorName(error)})`,
    );
  }
}
