/**
 * Pure derivation logic for the `iam/account` module — no Angular imports, unit-testable in
 * isolation (see `catalyst-project-structure`'s `*.derive.ts` convention).
 */

/** Minimal session facts `canShowImpersonateAction` needs — deliberately not a full port shape. */
export interface ImpersonateActionSession {
  /** `CurrentAccountService.hasPermission('oAuth.credential.impersonalize')`. */
  hasImpersonatePermission: boolean;
  /** `SessionStore.isImpersonating()` — true while the CURRENT session is itself impersonated. */
  isImpersonating: boolean;
  /** `CurrentAccountService.email()` — the operator's own email, to hide their own row. */
  currentEmail: string;
}

/**
 * Decides whether the "Impersonate" action is visible for `accountEmail` in the current session.
 * Mirrors every scenario of the `frontend-account-impersonation` delta spec's "account list offers
 * impersonation only to permitted operators" requirement:
 *   - hidden when the session lacks the permission,
 *   - hidden while the CURRENT session is itself impersonated (mirrors backend veto V2),
 *   - hidden on the operator's own row (mirrors backend veto V3).
 */
export function canShowImpersonateAction(
  accountEmail: string | null | undefined,
  session: ImpersonateActionSession,
): boolean {
  if (session.isImpersonating) return false;
  if (!session.hasImpersonatePermission) return false;
  // A null/undefined row email (service account) can never match the operator's own email.
  return accountEmail !== session.currentEmail;
}
