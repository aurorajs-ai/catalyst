import {
  OAUTH_SECOND_FACTOR,
  type IOAuthSecondFactor,
} from '@bridges/o-auth/second-factor/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { InvalidRequestError, oAuthSecondFactorRefusalError } from '../../domain/errors/index.js';
import type {
  OAuthConfirmTwoFactorEnrollmentInput,
  OAuthConfirmTwoFactorEnrollmentResult,
} from '../../domain/flows.types.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

/**
 * Handler of `POST /api/o-auth/sign-in/two-factor/enrollment/confirmation`: step 2 of the forced
 * enrollment. A valid first code activates two-factor authentication through the port, which hands
 * back the recovery codes; only then is the hub session created through the convergence point.
 * Nothing is created on any refusal.
 */
@Injectable()
export class OAuthConfirmTwoFactorEnrollmentHandler {
  constructor(
    @Inject(OAUTH_SECOND_FACTOR)
    private readonly secondFactor: IOAuthSecondFactor,
    private readonly completeSignIn: OAuthCompleteSignInService,
  ) {}

  async main(
    input: OAuthConfirmTwoFactorEnrollmentInput,
  ): Promise<OAuthConfirmTwoFactorEnrollmentResult> {
    const challenge = input.challenge?.trim();
    if (!challenge || !input.code) throw new InvalidRequestError();

    const outcome = await this.secondFactor.confirmEnrollment(challenge, input.code);
    if (outcome.status !== 'accepted') throw oAuthSecondFactorRefusalError(outcome.status);

    const { sessionId, expiresAt } = await this.completeSignIn.main(outcome.accountId);
    return {
      accountId: outcome.accountId,
      sessionId,
      expiresAt,
      recoveryCodes: outcome.recoveryCodes,
    };
  }
}
