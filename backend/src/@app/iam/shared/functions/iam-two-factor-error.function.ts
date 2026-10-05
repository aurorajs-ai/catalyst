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

// Each translation key is spelled in full so the i18n contract test (scripts/contracts) can find it.
const ERRORS: Record<IamTwoFactorErrorName, { message: string; translation: string }> = {
  twoFactorUnavailable: {
    message: 'Two-factor authentication is not available',
    translation: 'iam.error.twoFactorUnavailable',
  },
  twoFactorAlreadyEnabled: {
    message: 'Two-factor authentication is already enabled',
    translation: 'iam.error.twoFactorAlreadyEnabled',
  },
  twoFactorNotEnrolled: {
    message: 'Two-factor authentication enrollment has not been started',
    translation: 'iam.error.twoFactorNotEnrolled',
  },
  twoFactorNotEnabled: {
    message: 'Two-factor authentication is not enabled',
    translation: 'iam.error.twoFactorNotEnabled',
  },
  twoFactorRequired: {
    message: 'Two-factor authentication is required and cannot be disabled',
    translation: 'iam.error.twoFactorRequired',
  },
  invalidTwoFactorCode: {
    message: 'The code is not valid',
    translation: 'iam.error.invalidTwoFactorCode',
  },
  twoFactorLocked: {
    message: 'Two-factor verification is temporarily locked',
    translation: 'iam.error.twoFactorLocked',
  },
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
    ...ERRORS[name],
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
