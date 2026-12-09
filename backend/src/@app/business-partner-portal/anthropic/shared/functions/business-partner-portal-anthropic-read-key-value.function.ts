import type { IToolsKeyValueConfig } from '@bridges/tools/key-value/ports/index.js';

export function businessPartnerPortalAnthropicIsNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Reads one key-value the adapter needs on EVERY call, so an operator's change applies to the next
 * document. A failure to read propagates untouched (the database may be back on the next attempt);
 * a missing or wrong value is the error the caller gave, which each step translates its own way.
 */
export async function businessPartnerPortalAnthropicReadKeyValue<T>(
  keyValueConfig: IToolsKeyValueConfig,
  key: string,
  isValid: (value: unknown) => value is T,
  expected: string,
  createError: (message: string) => Error,
): Promise<T> {
  const value = await keyValueConfig.getKeyValue(key);

  if (value === null || value === undefined) {
    throw createError(`Key-value "${key}" has no value; set it in the key-value configuration.`);
  }

  if (!isValid(value)) {
    throw createError(`Key-value "${key}" must be ${expected}.`);
  }

  return value;
}
