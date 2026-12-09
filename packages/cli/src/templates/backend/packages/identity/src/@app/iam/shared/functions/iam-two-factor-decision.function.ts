import { iamTotpMatchStep } from './iam-totp.function.js';
import { iamTwoFactorChallengeMatches } from './iam-two-factor-challenge.function.js';
import {
  iamHashRecoveryCode,
  iamRecoveryDigestIndex,
} from './iam-two-factor-recovery-code.function.js';

/**
 * The second-factor rules as ONE pure function. The repository runs it between a row lock and the
 * write of its patch (design D5), so every rule that must not race — challenge, lock, counter,
 * step reuse, recovery-code consumption — is decided here from a single consistent snapshot.
 */

/** Row snapshot, already decoded: times are epoch ms on the DATABASE clock, the secret is plaintext. */
export interface IamTwoFactorDecisionState {
  nowMs: number;
  accountIsActive: boolean;
  isEnabled: boolean;
  secret: string | null;
  lastUsedStep: number | null;
  failedAttempts: number;
  lockedUntilMs: number | null;
  recoveryDigests: string[];
  challengeHash: string | null;
  challengeExpiresAtMs: number | null;
}

export type IamTwoFactorProof = { code: string } | { recoveryCode: string };

/** `verifier` marks the operations of the sign-in, which present a challenge; the rest act on the session owner. */
export type IamTwoFactorOperation =
  | { kind: 'sign-in'; verifier: string; proof: IamTwoFactorProof }
  | {
      kind: 'confirm-enrollment';
      verifier: string;
      code: string;
      newRecoveryDigests: string[];
    }
  | { kind: 'start-enrollment'; verifier: string; pendingSecretCiphertext: string }
  | { kind: 'activate'; code: string; newRecoveryDigests: string[] }
  | { kind: 'disable'; proof: IamTwoFactorProof }
  | { kind: 'regenerate'; code: string; newRecoveryDigests: string[] };

export type IamTwoFactorOutcome =
  | 'accepted'
  | 'invalid-code'
  | 'locked'
  | 'invalid-challenge'
  | 'not-enrolled'
  | 'not-enabled'
  | 'already-enabled';

/** Column patch keyed by the `iam_user` property names; `null` writes SQL NULL. */
export interface IamTwoFactorPatch {
  isTwoFactorAuthenticationEnabled?: boolean;
  twoFactorAuthenticationSecret?: string | null;
  twoFactorAuthenticationLastUsedStep?: number | null;
  twoFactorAuthenticationFailedAttempts?: number;
  twoFactorAuthenticationLockedUntil?: string | null;
  twoFactorAuthenticationRecoveryCodes?: string | null;
  twoFactorAuthenticationChallengeHash?: string | null;
  twoFactorAuthenticationChallengeExpiresAt?: string | null;
}

export interface IamTwoFactorDecision {
  outcome: IamTwoFactorOutcome;
  /** `null` = nothing to write. A rejected code still carries a patch: the counter. */
  patch: IamTwoFactorPatch | null;
}

export interface IamTwoFactorLimits {
  maxAttempts: number;
  lockSeconds: number;
}

const refuse = (outcome: IamTwoFactorOutcome): IamTwoFactorDecision => ({ outcome, patch: null });

const SUCCESS_RESET: IamTwoFactorPatch = {
  twoFactorAuthenticationFailedAttempts: 0,
  twoFactorAuthenticationLockedUntil: null,
};

const CHALLENGE_CLEARED: IamTwoFactorPatch = {
  twoFactorAuthenticationChallengeHash: null,
  twoFactorAuthenticationChallengeExpiresAt: null,
};

function isChallengeLive(state: IamTwoFactorDecisionState, verifier: string): boolean {
  return (
    state.accountIsActive &&
    state.challengeExpiresAtMs !== null &&
    state.challengeExpiresAtMs > state.nowMs &&
    iamTwoFactorChallengeMatches(verifier, state.challengeHash)
  );
}

function failure(
  state: IamTwoFactorDecisionState,
  limits: IamTwoFactorLimits,
): IamTwoFactorDecision {
  const attempts = state.failedAttempts + 1;

  if (attempts >= limits.maxAttempts) {
    return {
      outcome: 'locked',
      patch: {
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: new Date(
          state.nowMs + limits.lockSeconds * 1000,
        ).toISOString(),
      },
    };
  }

  return { outcome: 'invalid-code', patch: { twoFactorAuthenticationFailedAttempts: attempts } };
}

/** The step of an acceptable TOTP code: it must be newer than the last accepted one. */
function acceptableStep(state: IamTwoFactorDecisionState, code: string): number | null {
  if (!state.secret) return null;

  const step = iamTotpMatchStep(state.secret, code, state.nowMs / 1000);
  if (step === null) return null;
  if (state.lastUsedStep !== null && step <= state.lastUsedStep) return null;

  return step;
}

/** Outcome of presenting a proof: the patch that applies on success, or the failure/lock decision. */
function checkProof(
  state: IamTwoFactorDecisionState,
  limits: IamTwoFactorLimits,
  proof: IamTwoFactorProof,
  onSuccess: (spent: IamTwoFactorPatch) => IamTwoFactorPatch,
): IamTwoFactorDecision {
  if ('recoveryCode' in proof) {
    const digest = iamHashRecoveryCode(proof.recoveryCode);
    const index = iamRecoveryDigestIndex(state.recoveryDigests, digest);
    if (index === -1) return failure(state, limits);

    const remaining = state.recoveryDigests.filter((_, i) => i !== index);

    return {
      outcome: 'accepted',
      patch: onSuccess({ twoFactorAuthenticationRecoveryCodes: JSON.stringify(remaining) }),
    };
  }

  const step = acceptableStep(state, proof.code);
  if (step === null) return failure(state, limits);

  return {
    outcome: 'accepted',
    patch: onSuccess({ twoFactorAuthenticationLastUsedStep: step }),
  };
}

const isLocked = (state: IamTwoFactorDecisionState): boolean =>
  state.lockedUntilMs !== null && state.lockedUntilMs > state.nowMs;

export function iamDecideTwoFactor(
  state: IamTwoFactorDecisionState,
  operation: IamTwoFactorOperation,
  limits: IamTwoFactorLimits,
): IamTwoFactorDecision {
  // 1 — challenge (sign-in operations only): unknown, expired, replaced or inactive-account
  //     challenges are refused before anything is counted.
  if ('verifier' in operation && !isChallengeLive(state, operation.verifier)) {
    return refuse('invalid-challenge');
  }

  switch (operation.kind) {
    case 'start-enrollment':
      // An enrollment challenge belongs to a user without 2FA; a totp challenge cannot enrol.
      if (state.isEnabled) return refuse('invalid-challenge');
      return {
        outcome: 'accepted',
        patch: { twoFactorAuthenticationSecret: operation.pendingSecretCiphertext },
      };

    case 'sign-in':
      if (!state.isEnabled) return refuse('invalid-challenge');
      if (!state.secret) return refuse('not-enrolled');
      if (isLocked(state)) return refuse('locked');
      return checkProof(state, limits, operation.proof, (spent) => ({
        ...spent,
        ...SUCCESS_RESET,
        ...CHALLENGE_CLEARED,
      }));

    case 'confirm-enrollment':
      if (state.isEnabled) return refuse('invalid-challenge');
      if (!state.secret) return refuse('not-enrolled');
      if (isLocked(state)) return refuse('locked');
      return checkProof(state, limits, { code: operation.code }, (spent) => ({
        ...spent,
        isTwoFactorAuthenticationEnabled: true,
        twoFactorAuthenticationRecoveryCodes: JSON.stringify(operation.newRecoveryDigests),
        ...SUCCESS_RESET,
        ...CHALLENGE_CLEARED,
      }));

    case 'activate':
      if (state.isEnabled) return refuse('already-enabled');
      if (!state.secret) return refuse('not-enrolled');
      if (isLocked(state)) return refuse('locked');
      return checkProof(state, limits, { code: operation.code }, (spent) => ({
        ...spent,
        isTwoFactorAuthenticationEnabled: true,
        twoFactorAuthenticationRecoveryCodes: JSON.stringify(operation.newRecoveryDigests),
        ...SUCCESS_RESET,
      }));

    case 'disable':
      if (!state.isEnabled) return refuse('not-enabled');
      if (isLocked(state)) return refuse('locked');
      return checkProof(state, limits, operation.proof, () => ({
        isTwoFactorAuthenticationEnabled: false,
        twoFactorAuthenticationSecret: null,
        twoFactorAuthenticationRecoveryCodes: null,
        twoFactorAuthenticationLastUsedStep: null,
        ...SUCCESS_RESET,
        ...CHALLENGE_CLEARED,
      }));

    case 'regenerate':
      if (!state.isEnabled) return refuse('not-enabled');
      if (isLocked(state)) return refuse('locked');
      // A recovery code is not accepted here: it belongs to the very set being replaced.
      return checkProof(state, limits, { code: operation.code }, (spent) => ({
        ...spent,
        twoFactorAuthenticationRecoveryCodes: JSON.stringify(operation.newRecoveryDigests),
        ...SUCCESS_RESET,
      }));
  }
}
