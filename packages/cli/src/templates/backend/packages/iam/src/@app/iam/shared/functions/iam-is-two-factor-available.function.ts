/**
 * The ONE reader of the capability switch: the second factor exists only while the backend
 * variable `IAM_TWO_FACTOR_ENABLED` is exactly the string `true`. Structural parameter so the
 * function needs no `@nestjs/config` import (a leaf, usable from the adapter and the handlers).
 */
export function iamIsTwoFactorAvailable(config: { get: (key: string) => unknown }): boolean {
  return config.get('IAM_TWO_FACTOR_ENABLED') === 'true';
}
