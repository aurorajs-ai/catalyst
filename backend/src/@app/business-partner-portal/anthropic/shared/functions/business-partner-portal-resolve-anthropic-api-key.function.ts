export const ANTHROPIC_API_KEY_ENV_KEY = 'ANTHROPIC_API_KEY';

// FAIL-CLOSED: a missing or blank variable throws, so the wired adapter never starts
// half-configured. The message names the variable and never carries a value.
export function businessPartnerPortalResolveAnthropicApiKey(): string {
  const value = process.env[ANTHROPIC_API_KEY_ENV_KEY];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `${ANTHROPIC_API_KEY_ENV_KEY} is not configured; the Anthropic provider cannot start (fail-closed).`,
    );
  }

  return value;
}
