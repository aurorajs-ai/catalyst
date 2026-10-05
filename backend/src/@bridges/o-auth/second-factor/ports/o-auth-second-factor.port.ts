/**
 * o-auth's inward-facing port: the second step of a sign-in, expressed in o-auth's own vocabulary.
 * o-auth knows only "which step comes next", "is this proof accepted" and "which account is it";
 * the whole decision of WHETHER a sign-in needs a second factor (capability switch, user flag,
 * forced policy, account type) and how it is verified lives in the supplier, so o-auth holds no
 * two-factor policy.
 *
 * The implementation is `@bridges/iam/user/adapters/iam-second-factor.adapter.ts` (iam's outward
 * face) and the wiring is `@bridges/providers/o-auth-second-factor.bridge.ts`.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */

/** `none`: sign in now. Otherwise the client gets the next step and an opaque, single-use challenge. */
export type OAuthSecondFactorBegin =
  { step: 'none' } | { step: 'totp' | 'enroll'; challenge: string };

export type OAuthSecondFactorProof = { code: string } | { recoveryCode: string };

export type OAuthSecondFactorOutcome =
  | { status: 'accepted'; accountId: string }
  | { status: 'invalid-code' | 'locked' | 'invalid-challenge' };

export type OAuthSecondFactorEnrollmentStart =
  { status: 'started'; otpauthUri: string; secret: string } | { status: 'invalid-challenge' };

export type OAuthSecondFactorEnrollmentConfirmation =
  | { status: 'accepted'; accountId: string; recoveryCodes: string[] }
  | { status: 'invalid-code' | 'locked' | 'invalid-challenge' };

export interface IOAuthSecondFactor {
  /** Called after the password was verified. Issues the challenge when a second factor is needed. */
  begin(accountId: string): Promise<OAuthSecondFactorBegin>;

  verify(challenge: string, proof: OAuthSecondFactorProof): Promise<OAuthSecondFactorOutcome>;

  /** Forced enrollment, step 1: refuses a challenge that is not an enrollment one. Does not consume it. */
  startEnrollment(challenge: string): Promise<OAuthSecondFactorEnrollmentStart>;

  /** Forced enrollment, step 2: a valid first code activates 2FA, consumes the challenge and returns the recovery codes once. */
  confirmEnrollment(
    challenge: string,
    code: string,
  ): Promise<OAuthSecondFactorEnrollmentConfirmation>;
}
