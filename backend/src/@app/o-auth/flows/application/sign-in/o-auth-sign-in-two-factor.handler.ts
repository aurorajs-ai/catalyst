import {
  OAUTH_SECOND_FACTOR,
  type IOAuthSecondFactor,
  type OAuthSecondFactorProof,
} from '@bridges/o-auth/second-factor/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { InvalidRequestError, oAuthSecondFactorRefusalError } from '../../domain/errors/index.js';
import type { OAuthHubSessionGrant, OAuthSignInTwoFactorInput } from '../../domain/flows.types.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

/**
 * Handler of `POST /api/o-auth/sign-in/two-factor`: the second step of a sign-in. Verifies a TOTP
 * code or a recovery code against the challenge through the `OAUTH_SECOND_FACTOR` port and, only
 * when the port accepts, creates the hub session through the convergence point. It issues no
 * token, and nothing is created on any refusal.
 */
@Injectable()
export class OAuthSignInTwoFactorHandler {
  constructor(
    @Inject(OAUTH_SECOND_FACTOR)
    private readonly secondFactor: IOAuthSecondFactor,
    private readonly completeSignIn: OAuthCompleteSignInService,
  ) {}

  async main(input: OAuthSignInTwoFactorInput): Promise<OAuthHubSessionGrant> {
    const challenge = input.challenge?.trim();
    const hasCode = !!input.code;
    const hasRecoveryCode = !!input.recoveryCode;
    // Exactly one proof: a body carrying both (or neither) is malformed, not a wrong code.
    if (!challenge || hasCode === hasRecoveryCode) throw new InvalidRequestError();

    const proof: OAuthSecondFactorProof = hasCode
      ? { code: input.code as string }
      : { recoveryCode: input.recoveryCode as string };

    const outcome = await this.secondFactor.verify(challenge, proof);
    if (outcome.status !== 'accepted') throw oAuthSecondFactorRefusalError(outcome.status);

    const { sessionId, expiresAt } = await this.completeSignIn.main(outcome.accountId);
    return { accountId: outcome.accountId, sessionId, expiresAt };
  }
}
