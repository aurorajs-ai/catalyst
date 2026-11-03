import { iamBase32Decode, iamHotp } from './iam-totp.function.js';
import {
  iamCreateTwoFactorChallenge,
  iamParseTwoFactorChallenge,
} from './iam-two-factor-challenge.function.js';
import {
  iamDecideTwoFactor,
  type IamTwoFactorDecisionState,
  type IamTwoFactorOperation,
} from './iam-two-factor-decision.function.js';
import { iamHashRecoveryCode } from './iam-two-factor-recovery-code.function.js';

const USER_ID = '3f2b8c1e-5d4a-4f6b-9a7c-1e2d3c4b5a69';
const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const NOW_MS = 1_111_111_109_000;
const STEP = Math.floor(NOW_MS / 1000 / 30);
const LIMITS = { maxAttempts: 5, lockSeconds: 900 };

const codeOfStep = (step: number): string => iamHotp(iamBase32Decode(SECRET), step);

const RECOVERY_A = 'AAAA-BBBB-CCCC-DDDD';
const RECOVERY_B = 'EEEE-FFFF-GGGG-HHHH';
const NEW_DIGESTS = ['n1', 'n2'];

const issued = iamCreateTwoFactorChallenge(USER_ID);
const VERIFIER = iamParseTwoFactorChallenge(issued.challenge)!.verifier;

const makeState = (over: Partial<IamTwoFactorDecisionState> = {}): IamTwoFactorDecisionState => ({
  nowMs: NOW_MS,
  accountIsActive: true,
  isEnabled: true,
  secret: SECRET,
  lastUsedStep: null,
  failedAttempts: 0,
  lockedUntilMs: null,
  recoveryDigests: [iamHashRecoveryCode(RECOVERY_A), iamHashRecoveryCode(RECOVERY_B)],
  challengeHash: issued.digest,
  challengeExpiresAtMs: NOW_MS + 60_000,
  ...over,
});

const signIn = (proof: { code: string } | { recoveryCode: string }): IamTwoFactorOperation => ({
  kind: 'sign-in',
  verifier: VERIFIER,
  proof,
});

const decide = (state: IamTwoFactorDecisionState, operation: IamTwoFactorOperation) =>
  iamDecideTwoFactor(state, operation, LIMITS);

describe('iamDecideTwoFactor — challenge (sign-in)', () => {
  it('refuses a user with no live challenge, writing nothing', () => {
    const result = decide(makeState({ challengeHash: null }), signIn({ code: codeOfStep(STEP) }));

    expect(result).toEqual({ outcome: 'invalid-challenge', patch: null });
  });

  it('refuses a verifier that does not match the stored digest, without counting an attempt', () => {
    const result = decide(makeState(), {
      kind: 'sign-in',
      verifier: 'not-the-verifier',
      proof: { code: codeOfStep(STEP) },
    });

    expect(result).toEqual({ outcome: 'invalid-challenge', patch: null });
  });

  it('refuses an expired challenge even with a valid code', () => {
    const result = decide(
      makeState({ challengeExpiresAtMs: NOW_MS - 1 }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result).toEqual({ outcome: 'invalid-challenge', patch: null });
  });

  it('refuses a challenge whose expiry is missing', () => {
    const result = decide(
      makeState({ challengeExpiresAtMs: null }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result.outcome).toBe('invalid-challenge');
  });

  it('refuses when the account is no longer active', () => {
    const result = decide(
      makeState({ accountIsActive: false }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result).toEqual({ outcome: 'invalid-challenge', patch: null });
  });

  it('refuses a challenge of a user without 2FA (an enrollment challenge cannot sign in)', () => {
    const result = decide(makeState({ isEnabled: false }), signIn({ code: codeOfStep(STEP) }));

    expect(result).toEqual({ outcome: 'invalid-challenge', patch: null });
  });
});

describe('iamDecideTwoFactor — lock and counter', () => {
  it('answers locked WITHOUT counting while the lock is in the future, even for a correct code', () => {
    const result = decide(
      makeState({ lockedUntilMs: NOW_MS + 1000, failedAttempts: 2 }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result).toEqual({ outcome: 'locked', patch: null });
  });

  it('treats an expired lock as unlocked and resets the counter on success', () => {
    const result = decide(
      makeState({ lockedUntilMs: NOW_MS - 1, failedAttempts: 3 }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result.outcome).toBe('accepted');
    expect(result.patch).toMatchObject({
      twoFactorAuthenticationFailedAttempts: 0,
      twoFactorAuthenticationLockedUntil: null,
    });
  });

  it('counts a wrong code and keeps the challenge alive', () => {
    const result = decide(makeState({ failedAttempts: 1 }), signIn({ code: '000000' }));

    expect(result).toEqual({
      outcome: 'invalid-code',
      patch: { twoFactorAuthenticationFailedAttempts: 2 },
    });
  });

  it('locks at the Nth failure: lock instant = now + lockSeconds, counter back to 0, outcome locked', () => {
    const result = decide(makeState({ failedAttempts: 4 }), signIn({ code: '000000' }));

    expect(result).toEqual({
      outcome: 'locked',
      patch: {
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: new Date(NOW_MS + 900_000).toISOString(),
      },
    });
  });

  it('counts a malformed code like a wrong one', () => {
    const result = decide(makeState(), signIn({ code: 'abc' }));

    expect(result.outcome).toBe('invalid-code');
    expect(result.patch).toEqual({ twoFactorAuthenticationFailedAttempts: 1 });
  });
});

describe('iamDecideTwoFactor — TOTP code', () => {
  it('accepts the current code, stores its step, resets the counters and consumes the challenge', () => {
    const result = decide(makeState({ failedAttempts: 2 }), signIn({ code: codeOfStep(STEP) }));

    expect(result).toEqual({
      outcome: 'accepted',
      patch: {
        twoFactorAuthenticationLastUsedStep: STEP,
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: null,
        twoFactorAuthenticationChallengeHash: null,
        twoFactorAuthenticationChallengeExpiresAt: null,
      },
    });
  });

  it('accepts the previous step and stores THAT step', () => {
    const result = decide(makeState(), signIn({ code: codeOfStep(STEP - 1) }));

    expect(result.outcome).toBe('accepted');
    expect(result.patch).toMatchObject({ twoFactorAuthenticationLastUsedStep: STEP - 1 });
  });

  it('rejects a code two steps old', () => {
    const result = decide(makeState(), signIn({ code: codeOfStep(STEP - 2) }));

    expect(result.outcome).toBe('invalid-code');
  });

  it('rejects a replay: a step equal to the last used one, and counts it', () => {
    const result = decide(makeState({ lastUsedStep: STEP }), signIn({ code: codeOfStep(STEP) }));

    expect(result).toEqual({
      outcome: 'invalid-code',
      patch: { twoFactorAuthenticationFailedAttempts: 1 },
    });
  });

  it('rejects a step older than the last used one (current code after accepting the next step)', () => {
    const result = decide(
      makeState({ lastUsedStep: STEP + 1 }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result.outcome).toBe('invalid-code');
  });

  it('accepts a step newer than the last used one', () => {
    const result = decide(
      makeState({ lastUsedStep: STEP - 1 }),
      signIn({ code: codeOfStep(STEP) }),
    );

    expect(result.outcome).toBe('accepted');
  });
});

describe('iamDecideTwoFactor — recovery codes', () => {
  it('accepts a stored code (any typing), removes ONLY its digest and does not touch the step', () => {
    const result = decide(makeState(), signIn({ recoveryCode: 'aaaa bbbb cccc dddd' }));

    expect(result.outcome).toBe('accepted');
    expect(result.patch).toEqual({
      twoFactorAuthenticationRecoveryCodes: JSON.stringify([iamHashRecoveryCode(RECOVERY_B)]),
      twoFactorAuthenticationFailedAttempts: 0,
      twoFactorAuthenticationLockedUntil: null,
      twoFactorAuthenticationChallengeHash: null,
      twoFactorAuthenticationChallengeExpiresAt: null,
    });
  });

  it('writes an empty array, not null, when the last code is spent', () => {
    const result = decide(
      makeState({ recoveryDigests: [iamHashRecoveryCode(RECOVERY_A)] }),
      signIn({ recoveryCode: RECOVERY_A }),
    );

    expect(result.patch).toMatchObject({ twoFactorAuthenticationRecoveryCodes: '[]' });
  });

  it('rejects a code that is not stored (already used) and counts it', () => {
    const result = decide(
      makeState({ recoveryDigests: [iamHashRecoveryCode(RECOVERY_B)] }),
      signIn({ recoveryCode: RECOVERY_A }),
    );

    expect(result).toEqual({
      outcome: 'invalid-code',
      patch: { twoFactorAuthenticationFailedAttempts: 1 },
    });
  });
});

describe('iamDecideTwoFactor — confirm-enrollment (forced policy, inside the sign-in)', () => {
  const confirm = (
    over: Partial<IamTwoFactorDecisionState> = {},
    code = codeOfStep(STEP),
  ): ReturnType<typeof decide> =>
    decide(makeState({ isEnabled: false, ...over }), {
      kind: 'confirm-enrollment',
      verifier: VERIFIER,
      code,
      newRecoveryDigests: NEW_DIGESTS,
    });

  it('activates 2FA, stores the new digests and the step, and consumes the challenge', () => {
    expect(confirm()).toEqual({
      outcome: 'accepted',
      patch: {
        isTwoFactorAuthenticationEnabled: true,
        twoFactorAuthenticationRecoveryCodes: JSON.stringify(NEW_DIGESTS),
        twoFactorAuthenticationLastUsedStep: STEP,
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: null,
        twoFactorAuthenticationChallengeHash: null,
        twoFactorAuthenticationChallengeExpiresAt: null,
      },
    });
  });

  it('refuses a totp challenge (2FA already active): it cannot enrol', () => {
    expect(confirm({ isEnabled: true })).toEqual({ outcome: 'invalid-challenge', patch: null });
  });

  it('answers not-enrolled when no pending secret exists', () => {
    expect(confirm({ secret: null })).toEqual({ outcome: 'not-enrolled', patch: null });
  });

  it('counts a wrong code and leaves 2FA inactive', () => {
    const result = confirm({}, '000000');

    expect(result).toEqual({
      outcome: 'invalid-code',
      patch: { twoFactorAuthenticationFailedAttempts: 1 },
    });
  });

  it('refuses a recovery-code-shaped proof by construction: only `code` exists on this operation', () => {
    const result = confirm({}, RECOVERY_A);

    expect(result.outcome).toBe('invalid-code');
  });

  it('answers locked, consuming nothing, while locked even with a valid code', () => {
    expect(confirm({ lockedUntilMs: NOW_MS + 1000 })).toEqual({ outcome: 'locked', patch: null });
  });
});

describe('iamDecideTwoFactor — start-enrollment', () => {
  const start = (over: Partial<IamTwoFactorDecisionState> = {}) =>
    decide(makeState({ isEnabled: false, secret: null, ...over }), {
      kind: 'start-enrollment',
      verifier: VERIFIER,
      pendingSecretCiphertext: 'ciphertext',
    });

  it('stores the pending secret and leaves the challenge alive', () => {
    expect(start()).toEqual({
      outcome: 'accepted',
      patch: { twoFactorAuthenticationSecret: 'ciphertext' },
    });
  });

  it('refuses a totp challenge, leaving the stored secret unchanged', () => {
    expect(start({ isEnabled: true })).toEqual({ outcome: 'invalid-challenge', patch: null });
  });

  it('refuses an expired challenge', () => {
    expect(start({ challengeExpiresAtMs: NOW_MS })).toEqual({
      outcome: 'invalid-challenge',
      patch: null,
    });
  });
});

describe('iamDecideTwoFactor — activate (profile)', () => {
  const activate = (over: Partial<IamTwoFactorDecisionState> = {}, code = codeOfStep(STEP)) =>
    decide(makeState({ isEnabled: false, challengeHash: null, ...over }), {
      kind: 'activate',
      code,
      newRecoveryDigests: NEW_DIGESTS,
    });

  it('activates and stores the digests and the step, leaving any sign-in challenge untouched', () => {
    expect(activate()).toEqual({
      outcome: 'accepted',
      patch: {
        isTwoFactorAuthenticationEnabled: true,
        twoFactorAuthenticationRecoveryCodes: JSON.stringify(NEW_DIGESTS),
        twoFactorAuthenticationLastUsedStep: STEP,
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: null,
      },
    });
  });

  it('answers not-enrolled without a pending secret', () => {
    expect(activate({ secret: null })).toEqual({ outcome: 'not-enrolled', patch: null });
  });

  it('answers already-enabled when 2FA is active', () => {
    expect(activate({ isEnabled: true })).toEqual({ outcome: 'already-enabled', patch: null });
  });

  it('counts a wrong code toward the lock', () => {
    expect(activate({ failedAttempts: 4 }, '000000')).toEqual({
      outcome: 'locked',
      patch: {
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: new Date(NOW_MS + 900_000).toISOString(),
      },
    });
  });

  it('answers locked without counting while locked', () => {
    expect(activate({ lockedUntilMs: NOW_MS + 5 })).toEqual({ outcome: 'locked', patch: null });
  });
});

describe('iamDecideTwoFactor — disable (profile)', () => {
  const CLEARED = {
    isTwoFactorAuthenticationEnabled: false,
    twoFactorAuthenticationSecret: null,
    twoFactorAuthenticationRecoveryCodes: null,
    twoFactorAuthenticationLastUsedStep: null,
    twoFactorAuthenticationChallengeHash: null,
    twoFactorAuthenticationChallengeExpiresAt: null,
    twoFactorAuthenticationFailedAttempts: 0,
    twoFactorAuthenticationLockedUntil: null,
  };

  it('with a valid TOTP code clears every 2FA column', () => {
    const result = decide(makeState(), { kind: 'disable', proof: { code: codeOfStep(STEP) } });

    expect(result).toEqual({ outcome: 'accepted', patch: CLEARED });
  });

  it('with a recovery code clears every 2FA column, the set included', () => {
    const result = decide(makeState(), { kind: 'disable', proof: { recoveryCode: RECOVERY_A } });

    expect(result).toEqual({ outcome: 'accepted', patch: CLEARED });
  });

  it('answers not-enabled when 2FA is not active', () => {
    const result = decide(makeState({ isEnabled: false }), {
      kind: 'disable',
      proof: { code: codeOfStep(STEP) },
    });

    expect(result).toEqual({ outcome: 'not-enabled', patch: null });
  });

  it.each([
    ['a valid TOTP code', { code: codeOfStep(STEP) }],
    ['a valid recovery code', { recoveryCode: RECOVERY_A }],
  ])('answers locked, consuming nothing, while locked even with %s', (_label, proof) => {
    const result = decide(makeState({ lockedUntilMs: NOW_MS + 1000 }), { kind: 'disable', proof });

    expect(result).toEqual({ outcome: 'locked', patch: null });
  });

  it('keeps 2FA active and counts the failure on a wrong code', () => {
    const result = decide(makeState(), { kind: 'disable', proof: { code: '000000' } });

    expect(result).toEqual({
      outcome: 'invalid-code',
      patch: { twoFactorAuthenticationFailedAttempts: 1 },
    });
  });
});

describe('iamDecideTwoFactor — regenerate (profile)', () => {
  it('replaces the whole set with the new digests and stores the step', () => {
    const result = decide(makeState(), {
      kind: 'regenerate',
      code: codeOfStep(STEP),
      newRecoveryDigests: NEW_DIGESTS,
    });

    expect(result).toEqual({
      outcome: 'accepted',
      patch: {
        twoFactorAuthenticationRecoveryCodes: JSON.stringify(NEW_DIGESTS),
        twoFactorAuthenticationLastUsedStep: STEP,
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: null,
      },
    });
  });

  it('answers locked, consuming nothing, while locked even with a valid code', () => {
    const result = decide(makeState({ lockedUntilMs: NOW_MS + 1000 }), {
      kind: 'regenerate',
      code: codeOfStep(STEP),
      newRecoveryDigests: NEW_DIGESTS,
    });

    expect(result).toEqual({ outcome: 'locked', patch: null });
  });

  it('does NOT accept a recovery code: it is an invalid code and the stored set is untouched', () => {
    const result = decide(makeState(), {
      kind: 'regenerate',
      code: RECOVERY_A,
      newRecoveryDigests: NEW_DIGESTS,
    });

    expect(result).toEqual({
      outcome: 'invalid-code',
      patch: { twoFactorAuthenticationFailedAttempts: 1 },
    });
  });

  it('answers not-enabled when 2FA is not active', () => {
    const result = decide(makeState({ isEnabled: false }), {
      kind: 'regenerate',
      code: codeOfStep(STEP),
      newRecoveryDigests: NEW_DIGESTS,
    });

    expect(result).toEqual({ outcome: 'not-enabled', patch: null });
  });
});
