import type { MaskedPropertyQueryExemption } from './masked-property-exemption.js';
import { exemptionCovers, unsafeAllowMaskedPropertyQuery } from './masked-property-exemption.js';

describe('masked-property-exemption', () => {
  describe('unsafeAllowMaskedPropertyQuery', () => {
    it('returns a value naming the exact properties and the reason', () => {
      const exemption = unsafeAllowMaskedPropertyQuery({
        aggregate: 'OAuthRefreshToken',
        properties: ['token'],
        reason: 'refresh grant must resolve the exact presented token',
      });

      expect(exemption.properties).toEqual(['token']);
      expect(exemption.reason).toBe('refresh grant must resolve the exact presented token');
    });

    it('rejects an empty properties array', () => {
      expect(() =>
        unsafeAllowMaskedPropertyQuery({ aggregate: 'A', properties: [], reason: 'some reason' }),
      ).toThrow();
    });

    it('rejects an empty reason', () => {
      expect(() =>
        unsafeAllowMaskedPropertyQuery({ aggregate: 'A', properties: ['token'], reason: '' }),
      ).toThrow();
    });

    it('rejects a whitespace-only reason', () => {
      expect(() =>
        unsafeAllowMaskedPropertyQuery({ aggregate: 'A', properties: ['token'], reason: '   ' }),
      ).toThrow();
    });

    it('the branded type cannot be produced by a plain object literal', () => {
      // @ts-expect-error — MaskedPropertyQueryExemption carries a non-exported brand; the only
      // way to construct one is the factory above.
      const forged: MaskedPropertyQueryExemption = {
        aggregate: 'A',
        properties: ['token'],
        reason: 'forged',
      };
      expect(forged).toBeDefined(); // silence unused-var — the assertion is the @ts-expect-error itself
    });
  });

  describe('exemptionCovers', () => {
    it('returns true when the exemption names the property', () => {
      const exemption = unsafeAllowMaskedPropertyQuery({
        aggregate: 'OAuthRefreshToken',
        properties: ['token'],
        reason: 'x',
      });
      expect(exemptionCovers(exemption, 'OAuthRefreshToken', 'token')).toBe(true);
    });

    it('returns false when the exemption names a DIFFERENT property', () => {
      const exemption = unsafeAllowMaskedPropertyQuery({
        aggregate: 'IamUser',
        properties: ['rememberToken'],
        reason: 'x',
      });
      expect(exemptionCovers(exemption, 'IamUser', 'password')).toBe(false);
    });

    it('returns false when no exemption is passed', () => {
      expect(exemptionCovers(undefined, 'OAuthRefreshToken', 'token')).toBe(false);
    });
  });
});

describe('masked-property-exemption — the brand is checked at RUNTIME, not only by the compiler', () => {
  it('a forged object literal cast to the branded type is NOT honoured', () => {
    // `as MaskedPropertyQueryExemption` silences the compiler; nothing but the factory can produce
    // the brand, so `exemptionCovers` must refuse a value that lacks it.
    const forged = {
      aggregate: 'OAuthRefreshToken',
      properties: ['token'],
      reason: 'forged',
    } as unknown as MaskedPropertyQueryExemption;

    expect(exemptionCovers(forged, 'OAuthRefreshToken', 'token')).toBe(false);
  });

  it('a factory-built exemption IS honoured', () => {
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthRefreshToken',
      properties: ['token'],
      reason: 'refresh grant',
    });

    expect(exemptionCovers(exemption, 'OAuthRefreshToken', 'token')).toBe(true);
  });
});

describe('masked-property-exemption — an exemption is scoped to ONE aggregate', () => {
  it('does not cover the same property name on a DIFFERENT aggregate', () => {
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthRefreshToken',
      properties: ['token'],
      reason: 'refresh grant',
    });

    expect(exemptionCovers(exemption, 'OAuthAccessToken', 'token')).toBe(false);
  });

  it('rejects construction with a blank aggregate', () => {
    expect(() =>
      unsafeAllowMaskedPropertyQuery({ aggregate: '   ', properties: ['token'], reason: 'x' }),
    ).toThrow();
  });
});
