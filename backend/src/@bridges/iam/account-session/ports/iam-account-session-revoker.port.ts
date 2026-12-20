import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/**
 * iam's outward-facing port: end every session of an account (access tokens, refresh tokens and
 * hub sessions), expressed in iam's own vocabulary. IAM calls it, in the same request as the write,
 * when an account stops being active, its password changes or its user is deleted. With
 * `options.transaction` the revocation joins that transaction and is undone if it rolls back.
 *
 * Idempotent: rows already revoked stay revoked and no error is raised. The implementation is in
 * `@bridges/o-auth/session/adapters/o-auth-account-session-revoker.adapter.ts` and the wiring in
 * `@bridges/providers/iam-account-session-revoker.bridge.ts`.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
export interface IIamAccountSessionRevoker {
  revokeAllForAccounts(accountIds: string[], options?: RepositoryOptions): Promise<void>;
}
