import type { BadRequestException } from '@nestjs/common';
import { InvalidChallengeError } from './invalid-challenge.error.js';
import { InvalidCodeError } from './invalid-code.error.js';
import { TwoFactorLockedError } from './two-factor-locked.error.js';

/** The OAuth error of a refusal reported by the `OAUTH_SECOND_FACTOR` port. */
export function oAuthSecondFactorRefusalError(
  status: 'invalid-code' | 'locked' | 'invalid-challenge',
): BadRequestException {
  switch (status) {
    case 'invalid-code':
      return new InvalidCodeError();
    case 'locked':
      return new TwoFactorLockedError();
    case 'invalid-challenge':
      return new InvalidChallengeError();
  }
}
