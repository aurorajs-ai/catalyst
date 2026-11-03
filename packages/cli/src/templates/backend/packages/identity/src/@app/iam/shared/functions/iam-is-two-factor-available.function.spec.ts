import { iamIsTwoFactorAvailable } from './iam-is-two-factor-available.function.js';

const configWith = (value: unknown) => ({
  get: (key: string) => (key === 'IAM_TWO_FACTOR_ENABLED' ? value : 'true'),
});

describe('iamIsTwoFactorAvailable', () => {
  it('is true only for the string "true"', () => {
    expect(iamIsTwoFactorAvailable(configWith('true'))).toBe(true);
  });

  it.each(['false', 'TRUE', '1', 'yes', '', ' true', undefined, true])(
    'is false for %j: any other value, or its absence, disables the capability',
    (value) => {
      expect(iamIsTwoFactorAvailable(configWith(value))).toBe(false);
    },
  );
});
