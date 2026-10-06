// Pure function test — no DI, no decorators.
import {
  businessPartnerPortalTinKeys,
  businessPartnerPortalTinKeysColumn,
  businessPartnerPortalTinsMatch,
} from './business-partner-portal-tin-keys.function.js';

describe('businessPartnerPortalTinKeys', () => {
  it.each(['B-83910570', 'b83910570', 'B 83910570', 'B.83910570', ' b-839.105 70 '])(
    'normalizes %j to the single key b83910570 in upper case',
    (tin) => {
      expect(businessPartnerPortalTinKeys(tin)).toEqual(['B83910570']);
    },
  );

  it.each(['B/83910570', 'B_83910570', '(B)83910570', 'B\\83910570', 'B,83910570'])(
    'removes every character outside A-Z and 0-9: %j becomes the single key B83910570',
    (tin) => {
      expect(businessPartnerPortalTinKeys(tin)).toEqual(['B83910570']);
    },
  );

  it('does not strip a printed label: RNC 101500156 does not match 101500156 (documented limit)', () => {
    expect(businessPartnerPortalTinsMatch('RNC 101500156', '101500156')).toBe(false);
    expect(businessPartnerPortalTinKeys('RNC 101500156')).toEqual(['RNC101500156', 'C101500156']);
  });

  it('yields the full key and the key without a two-letter country prefix', () => {
    expect(businessPartnerPortalTinKeys('ESB83910570')).toEqual(['ESB83910570', 'B83910570']);
  });

  it('strips the prefix only when both leading characters are letters', () => {
    expect(businessPartnerPortalTinKeys('FR 12 345678901')).toEqual([
      'FR12345678901',
      '12345678901',
    ]);
    expect(businessPartnerPortalTinKeys('B83910570')).toEqual(['B83910570']);
    expect(businessPartnerPortalTinKeys('1B83910570')).toEqual(['1B83910570']);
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
    ['ES-B83910570', ['ESB83910570', 'B83910570']],
    ['B/83910570', ['B83910570']],
    ['FR 12 345678901', ['FR12345678901', '12345678901']],
    ['B83910570', ['B83910570']],
    ['ES', ['ES']],
    [null, []],
    ['--', []],
  ])('keys of %j are %j', (tin, keys) => {
    expect(businessPartnerPortalTinKeys(tin)).toEqual(keys);
  });
});

describe('businessPartnerPortalTinsMatch', () => {
  it('matches the same CIF written in different forms', () => {
    expect(businessPartnerPortalTinsMatch('B-83910570', 'b83910570')).toBe(true);
    expect(businessPartnerPortalTinsMatch('B 83910570', 'B.83910570')).toBe(true);
  });

  it('matches a CIF with a country prefix against the same CIF without it, in both directions', () => {
    expect(businessPartnerPortalTinsMatch('ESB83910570', 'B83910570')).toBe(true);
    expect(businessPartnerPortalTinsMatch('B83910570', 'ES-B83910570')).toBe(true);
  });

  it('matches a French VAT number against its bare number', () => {
    expect(businessPartnerPortalTinsMatch('FR 12 345678901', '12345678901')).toBe(true);
  });

  it('does not match different CIFs', () => {
    expect(businessPartnerPortalTinsMatch('B83910570', 'B83910571')).toBe(false);
  });

  it('matches nothing when either side is null or blank', () => {
    expect(businessPartnerPortalTinsMatch(null, 'B83910570')).toBe(false);
    expect(businessPartnerPortalTinsMatch('B83910570', undefined)).toBe(false);
    expect(businessPartnerPortalTinsMatch('  ', '  ')).toBe(false);
    expect(businessPartnerPortalTinsMatch(null, null)).toBe(false);
  });
});

describe('businessPartnerPortalTinKeysColumn', () => {
  it('is the keys of the tin', () => {
    expect(businessPartnerPortalTinKeysColumn('ES-B83910570')).toEqual([
      'ESB83910570',
      'B83910570',
    ]);
  });

  it.each([null, undefined, '', '--'])('is NULL (not an empty array) for %j', (tin) => {
    expect(businessPartnerPortalTinKeysColumn(tin)).toBeNull();
  });
});
