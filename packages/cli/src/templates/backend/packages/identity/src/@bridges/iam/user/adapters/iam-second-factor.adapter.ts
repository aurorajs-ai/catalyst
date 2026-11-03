import { iamParseTwoFactorChallenge, type IamTwoFactorOutcome } from '@app/iam/shared/index.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import type {
  IOAuthSecondFactor,
  OAuthSecondFactorBegin,
  OAuthSecondFactorEnrollmentConfirmation,
  OAuthSecondFactorEnrollmentStart,
  OAuthSecondFactorOutcome,
  OAuthSecondFactorProof,
} from '@bridges/o-auth/second-factor/index.js';
import { Injectable } from '@nestjs/common';

type Refusal = Extract<
  OAuthSecondFactorOutcome,
  { status: 'invalid-code' | 'locked' | 'invalid-challenge' }
>;

/**
 * What a refusal of the sign-in operations looks like to o-auth. `not-enrolled` (a user flagged
 * as enabled with no secret) and the two outcomes the sign-in operations never produce collapse
 * into "the challenge is useless": the client restarts from the password.
 */
function toRefusal(outcome: Exclude<IamTwoFactorOutcome, 'accepted'>): Refusal {
  switch (outcome) {
    case 'invalid-code':
    case 'locked':
      return { status: outcome };
    case 'invalid-challenge':
    case 'not-enrolled':
    case 'not-enabled':
    case 'already-enabled':
      return { status: 'invalid-challenge' };
  }
}

/**
 * Supplier side of `OAUTH_SECOND_FACTOR`: o-auth asks, in its own vocabulary, which step follows a
 * correct password and whether a proof is accepted; every rule behind the answer is IAM's.
 */
@Injectable()
export class IamSecondFactorAdapter implements IOAuthSecondFactor {
  constructor(private readonly twoFactorService: IamTwoFactorService) {}

  async begin(accountId: string): Promise<OAuthSecondFactorBegin> {
    if (!this.twoFactorService.isAvailable()) return { step: 'none' };

    const summary = await this.twoFactorService.findSummaryByAccountId(accountId);
    if (!summary) return { step: 'none' };

    // The policy is read only when the answer depends on it: an active 2FA asks for the code anyway.
    const step = summary.isEnabled
      ? 'totp'
      : summary.accountType === 'USER' && (await this.twoFactorService.isPolicyRequired())
        ? 'enroll'
        : null;
    if (!step) return { step: 'none' };

    return { step, challenge: await this.twoFactorService.issueChallenge(summary.userId) };
  }

  async verify(
    challenge: string,
    proof: OAuthSecondFactorProof,
  ): Promise<OAuthSecondFactorOutcome> {
    const parsed = iamParseTwoFactorChallenge(challenge);
    if (!parsed) return { status: 'invalid-challenge' };

    const result = await this.twoFactorService.signIn(parsed.userId, parsed.verifier, proof);

    return result.outcome === 'accepted'
      ? { status: 'accepted', accountId: result.accountId }
      : toRefusal(result.outcome);
  }

  async startEnrollment(challenge: string): Promise<OAuthSecondFactorEnrollmentStart> {
    const parsed = iamParseTwoFactorChallenge(challenge);
    if (!parsed) return { status: 'invalid-challenge' };

    return this.twoFactorService.startEnrollmentWithChallenge(parsed.userId, parsed.verifier);
  }

  async confirmEnrollment(
    challenge: string,
    code: string,
  ): Promise<OAuthSecondFactorEnrollmentConfirmation> {
    const parsed = iamParseTwoFactorChallenge(challenge);
    if (!parsed) return { status: 'invalid-challenge' };

    const result = await this.twoFactorService.confirmEnrollment(
      parsed.userId,
      parsed.verifier,
      code,
    );

    return result.outcome === 'accepted'
      ? {
          status: 'accepted',
          accountId: result.accountId,
          recoveryCodes: result.recoveryCodes,
        }
      : toRefusal(result.outcome);
  }
}
