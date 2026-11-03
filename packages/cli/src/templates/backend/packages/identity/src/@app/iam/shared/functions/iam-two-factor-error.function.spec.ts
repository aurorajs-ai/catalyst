import { ConflictException } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  iamTwoFactorError,
  iamTwoFactorOutcomeError,
  type IamTwoFactorErrorName,
} from './iam-two-factor-error.function.js';

const NAMES: Array<[IamTwoFactorErrorName, number]> = [
  ['twoFactorUnavailable', 400],
  ['twoFactorAlreadyEnabled', 409],
  ['twoFactorNotEnrolled', 400],
  ['twoFactorNotEnabled', 400],
  ['twoFactorRequired', 409],
  ['invalidTwoFactorCode', 400],
  ['twoFactorLocked', 400],
];

describe('iamTwoFactorError', () => {
  it.each(NAMES)(
    '%s answers HTTP %i with its translation key and a statusCode in the body',
    (name, status) => {
      const error = iamTwoFactorError(name);

      expect(error.getStatus()).toBe(status);
      expect(error.getResponse()).toMatchObject({
        statusCode: status,
        translation: `iam.error.${name}`,
      });
    },
  );

  it('uses a 409 Conflict exception for the two conflicts', () => {
    expect(iamTwoFactorError('twoFactorAlreadyEnabled')).toBeInstanceOf(ConflictException);
    expect(iamTwoFactorError('twoFactorRequired')).toBeInstanceOf(ConflictException);
  });

  it.each(['en', 'es'])(
    'has a non-empty %s text for every key, so the error pipeline resolves it',
    (lang) => {
      const catalog = JSON.parse(
        readFileSync(join(process.cwd(), 'src', 'i18n', lang, 'iam.json'), 'utf8'),
      ) as { error: Record<string, string> };

      for (const [name] of NAMES) {
        expect(catalog.error[name], `${lang}: iam.error.${name}`).toEqual(expect.any(String));
        expect(catalog.error[name].length).toBeGreaterThan(0);
      }
    },
  );
});

describe('iamTwoFactorOutcomeError', () => {
  it.each([
    ['invalid-code', 'invalidTwoFactorCode'],
    ['locked', 'twoFactorLocked'],
    ['not-enrolled', 'twoFactorNotEnrolled'],
    ['not-enabled', 'twoFactorNotEnabled'],
    ['already-enabled', 'twoFactorAlreadyEnabled'],
  ] as const)('maps the decision outcome %s to %s', (outcome, name) => {
    expect(iamTwoFactorOutcomeError(outcome).getResponse()).toMatchObject({
      translation: `iam.error.${name}`,
    });
  });
});
