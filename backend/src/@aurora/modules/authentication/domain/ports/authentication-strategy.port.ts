import type { Request } from 'express';
import type { StrategyOptionsWithRequest } from 'passport-jwt';
import type { AuthenticatedAccount } from './account-loader.port.js';

export interface IAuthenticationStrategy {
  getPassportOptions(): StrategyOptionsWithRequest;
  /**
   * F4 fix (security review, gate 12.2): tightened from `Promise<object>` to
   * `Promise<AuthenticatedAccount>` so every strategy is COMPILE-TIME required to populate
   * `impersonatedBy` (never leave it `undefined`). Before this, `AuroraHubConsumerAdapter`
   * returned the hub payload verbatim with no `impersonatedBy` field at all; V2's `!== null`
   * check then treated `undefined !== null` as true and refused every impersonation request in
   * hub mode — the feature was silently dead (fail-closed by accident, not by design).
   */
  validate(req: Request, payload: Record<string, unknown>): Promise<AuthenticatedAccount>;
}
