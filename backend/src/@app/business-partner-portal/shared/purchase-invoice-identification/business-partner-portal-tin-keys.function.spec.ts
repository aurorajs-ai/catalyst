// Pure function test — no DI, no decorators.
import {
  businessPartnerPortalTinKeys,
  businessPartnerPortalTinKeysColumn,
  businessPartnerPortalTinsMatch,
} from './business-partner-portal-tin-keys.function.js';

describe('businessPartnerPortalTinKeys', () => {
  it.each(['B-70000013', 'b70000013', 'B 70000013', 'B.70000013', ' b-700.000 13 '])(
    'normalizes %j to the single key b70000013 in upper case',
    (tin) => {
      expect(businessPartnerPortalTinKeys(tin)).toEqual(['B70000013']);
    },
  );

  it.each(['B/70000013', 'B_70000013', '(B)70000013', 'B\\70000013', 'B,70000013'])(
    'removes every character outside A-Z and 0-9: %j becomes the single key B70000013',
    (tin) => {
      expect(businessPartnerPortalTinKeys(tin)).toEqual(['B70000013']);
    },
  );

  it('does not strip a printed label: RNC 101500156 does not match 101500156 (documented limit)', () => {
    expect(businessPartnerPortalTinsMatch('RNC 101500156', '101500156')).toBe(false);
    expect(businessPartnerPortalTinKeys('RNC 101500156')).toEqual(['RNC101500156', 'C101500156']);
  });

  it('yields the full key and the key without a two-letter country prefix', () => {
    expect(businessPartnerPortalTinKeys('ESB70000013')).toEqual(['ESB70000013', 'B70000013']);
  });

  it('strips the prefix only when both leading characters are letters', () => {
    expect(businessPartnerPortalTinKeys('FR 12 345678901')).toEqual([
      'FR12345678901',
      '12345678901',
    ]);
    expect(businessPartnerPortalTinKeys('B70000013')).toEqual(['B70000013']);
    expect(businessPartnerPortalTinKeys('1B70000013')).toEqual(['1B70000013']);
  });

  it('yields no prefix-less key when nothing follows the two letters', () => {
    expect(businessPartnerPortalTinKeys('ES')).toEqual(['ES']);
  });

  it.each([null, undefined, '', '   ', '-. ', '/_()', '--'])('yields no key for %j', (tin) => {
    expect(businessPartnerPortalTinKeys(tin)).toEqual([]);
  });
});

// The same list is run through the SQL of 0006_backfill_business_partner_tin_keys.sql (read-only
// SELECT, launched against the database): both sides must produce these arrays.
describe('businessPartnerPortalTinKeys backfill fixture', () => {
  it.each([
    ['ES-B70000013', ['ESB70000013', 'B70000013']],
    ['B/70000013', ['B70000013']],
    ['FR 12 345678901', ['FR12345678901', '12345678901']],
    ['B70000013', ['B70000013']],
    ['ES', ['ES']],
    [null, []],
    ['--', []],
  ])('keys of %j are %j', (tin, keys) => {
    expect(businessPartnerPortalTinKeys(tin)).toEqual(keys);
  });
});

describe('businessPartnerPortalTinsMatch', () => {
  it('matches the same CIF written in different forms', () => {
    expect(businessPartnerPortalTinsMatch('B-70000013', 'b70000013')).toBe(true);
    expect(businessPartnerPortalTinsMatch('B 70000013', 'B.70000013')).toBe(true);
  });

  it('matches a CIF with a country prefix against the same CIF without it, in both directions', () => {
    expect(businessPartnerPortalTinsMatch('ESB70000013', 'B70000013')).toBe(true);
    expect(businessPartnerPortalTinsMatch('B70000013', 'ES-B70000013')).toBe(true);
  });

  it('matches a French VAT number against its bare number', () => {
    expect(businessPartnerPortalTinsMatch('FR 12 345678901', '12345678901')).toBe(true);
  });

  it('does not match different CIFs', () => {
    expect(businessPartnerPortalTinsMatch('B70000013', 'B70000010')).toBe(false);
  });

  it('matches nothing when either side is null or blank', () => {
    expect(businessPartnerPortalTinsMatch(null, 'B70000013')).toBe(false);
    expect(businessPartnerPortalTinsMatch('B70000013', undefined)).toBe(false);
    expect(businessPartnerPortalTinsMatch('  ', '  ')).toBe(false);
    expect(businessPartnerPortalTinsMatch(null, null)).toBe(false);
  });
});

describe('businessPartnerPortalTinKeysColumn', () => {
  it('is the keys of the tin', () => {
    expect(businessPartnerPortalTinKeysColumn('ES-B70000013')).toEqual([
      'ESB70000013',
      'B70000013',
    ]);
  });

  it.each([null, undefined, '', '--'])('is NULL (not an empty array) for %j', (tin) => {
    expect(businessPartnerPortalTinKeysColumn(tin)).toBeNull();
  });
});
