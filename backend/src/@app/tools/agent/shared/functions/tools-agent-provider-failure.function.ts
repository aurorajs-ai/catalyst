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
  const detail = `${name}${typeof status === 'number' ? `, status ${status}` : ''}`;
  if (isBillingProblem(error)) {
    return new ToolsAgentRunError(
      'REJECTED_CREDENTIAL',
      `The ${provider} account has no credit or a billing problem (${detail})`,
      answered,
    );
  }
  const code = typeof status === 'number' ? CODE_BY_STATUS[status] : undefined;

  return new ToolsAgentRunError(
    code ?? 'PROVIDER_FAILED',
    `The ${provider} request failed (${detail})`,
    answered,
  );
}

// An account without credit answers 400 like a bad request, and only its text tells them apart.
// The text is read to choose the code and goes nowhere.
function isBillingProblem(error: unknown): boolean {
  const { type, status, message } = (error ?? {}) as Record<string, unknown>;

  return (
    type === 'billing_error' ||
    (status === 400 && typeof message === 'string' && /credit balance/i.test(message))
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
