import { ToolsAgentRunError, type ToolsAgentRunErrorCode } from '@bridges/tools/agent/index.js';

const CODE_BY_STATUS: Record<number, ToolsAgentRunErrorCode> = {
  400: 'REQUEST_REJECTED',
  401: 'REJECTED_CREDENTIAL',
  402: 'REJECTED_CREDENTIAL',
  403: 'REJECTED_CREDENTIAL',
  404: 'UNUSABLE_MODEL',
  413: 'REQUEST_REJECTED',
  422: 'REQUEST_REJECTED',
};

/**
 * What a failed SDK call means. Only the class of the error and the status are kept: the message
 * of a provider may echo the request or the credential.
 */
export function toolsAgentProviderFailure(
  provider: string,
  error: unknown,
  answered?: ConstructorParameters<typeof ToolsAgentRunError>[2],
): ToolsAgentRunError {
  if (error instanceof ToolsAgentRunError) return error;

  const status = (error as { status?: unknown } | null)?.status;
  const name = error instanceof Error ? error.constructor.name : typeof error;
  const code = typeof status === 'number' ? CODE_BY_STATUS[status] : undefined;

  return new ToolsAgentRunError(
    code ?? 'PROVIDER_FAILED',
    `The ${provider} request failed (${name}${typeof status === 'number' ? `, status ${status}` : ''})`,
    answered,
  );
}

/** Read on each call, never at boot: a project that does not use the provider boots without it. */
export function toolsAgentProviderVariable(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new ToolsAgentRunError(
      'MISSING_CONFIGURATION',
      `The environment variable ${name} has no value`,
    );
  }

  return value;
}
