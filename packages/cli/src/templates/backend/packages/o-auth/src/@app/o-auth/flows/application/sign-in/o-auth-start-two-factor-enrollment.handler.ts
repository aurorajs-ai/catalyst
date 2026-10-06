import {
  OAUTH_SECOND_FACTOR,
  type IOAuthSecondFactor,
} from '@bridges/o-auth/second-factor/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { InvalidChallengeError, InvalidRequestError } from '../../domain/errors/index.js';
import type {
  OAuthStartTwoFactorEnrollmentInput,
  OAuthStartTwoFactorEnrollmentResult,
} from '../../domain/flows.types.js';

/**
 * Handler of `POST /api/o-auth/sign-in/two-factor/enrollment`: step 1 of the forced enrollment
 * inside a sign-in. Asks the port to generate the pending secret for an `enroll` challenge and
 * returns it once. It consumes nothing and creates no session: the challenge survives until the
 * confirmation.
 */
@Injectable()
export class OAuthStartTwoFactorEnrollmentHandler {
  constructor(
    @Inject(OAUTH_SECOND_FACTOR)
    private readonly secondFactor: IOAuthSecondFactor,
  ) {}

  async main(
    input: OAuthStartTwoFactorEnrollmentInput,
  ): Promise<OAuthStartTwoFactorEnrollmentResult> {
    const challenge = input.challenge?.trim();
    if (!challenge) throw new InvalidRequestError();

    const started = await this.secondFactor.startEnrollment(challenge);
    if (started.status !== 'started') throw new InvalidChallengeError();

    return { otpauthUri: started.otpauthUri, secret: started.secret };
  }
}
