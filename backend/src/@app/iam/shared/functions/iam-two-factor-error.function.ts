import { BadRequestException, ConflictException, type HttpException } from '@nestjs/common';
import type { IamTwoFactorOutcome } from './iam-two-factor-decision.function.js';

export type IamTwoFactorErrorName =
  | 'twoFactorUnavailable'
  | 'twoFactorAlreadyEnabled'
  | 'twoFactorNotEnrolled'
  | 'twoFactorNotEnabled'
  | 'twoFactorRequired'
  | 'invalidTwoFactorCode'
  | 'twoFactorLocked';

const MESSAGES: Record<IamTwoFactorErrorName, string> = {
  twoFactorUnavailable: 'Two-factor authentication is not available',
  twoFactorAlreadyEnabled: 'Two-factor authentication is already enabled',
  twoFactorNotEnrolled: 'Two-factor authentication enrollment has not been started',
  twoFactorNotEnabled: 'Two-factor authentication is not enabled',
  twoFactorRequired: 'Two-factor authentication is required and cannot be disabled',
  invalidTwoFactorCode: 'The code is not valid',
  twoFactorLocked: 'Two-factor verification is temporarily locked',
};

const CONFLICTS: ReadonlySet<IamTwoFactorErrorName> = new Set([
  'twoFactorAlreadyEnabled',
  'twoFactorRequired',
]);

/** Translated error body (`statusCode` + `translation`), the shape the Aurora error pipeline resolves from `iam.json`. */
export function iamTwoFactorError(name: IamTwoFactorErrorName): HttpException {
  const isConflict = CONFLICTS.has(name);
  const body = {
    statusCode: isConflict ? 409 : 400,
    message: MESSAGES[name],
    translation: `iam.error.${name}`,
  };

  return isConflict ? new ConflictException(body) : new BadRequestException(body);
}

const OUTCOME_ERRORS: Record<
  Exclude<IamTwoFactorOutcome, 'accepted' | 'invalid-challenge'>,
  IamTwoFactorErrorName
> = {
  'invalid-code': 'invalidTwoFactorCode',
  locked: 'twoFactorLocked',
  'not-enrolled': 'twoFactorNotEnrolled',
  'not-enabled': 'twoFactorNotEnabled',
  'already-enabled': 'twoFactorAlreadyEnabled',
};

/** For the profile operations, which never face a challenge: every refusal outcome has its own error. */
export function iamTwoFactorOutcomeError(
  outcome: Exclude<IamTwoFactorOutcome, 'accepted' | 'invalid-challenge'>,
): HttpException {
  return iamTwoFactorError(OUTCOME_ERRORS[outcome]);
}
