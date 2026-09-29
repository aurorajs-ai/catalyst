import { createHash } from 'node:crypto';

import { BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG } from './business-partner-portal-payment-method-catalog-seed.data.js';

const NAMESPACE = '3eb6ecd7-2f06-4d41-934c-3f813c96982a';

/**
 * RFC 4122 UUID v5 with `node:crypto` (`uuid` is not a backend dependency). Used ONLY to
 * independently RECOMPUTE the literal ids of the seed data from their codes.
 */
function uuidV5(name: string, namespace: string): string {
  const namespaceBytes = Buffer.from(namespace.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1').update(namespaceBytes).update(Buffer.from(name, 'utf8')).digest();

  const bytes = hash.subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

const catalog = BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG;
const byCode = (code: string) => catalog.find((row) => row.code === code);

describe('business-partner-portal payment-method catalog seed data', () => {
  it('has exactly 17 rows: 8 OUTGOING and 9 INCOMING', () => {
    expect(catalog.length).toBe(17);
    expect(catalog.filter((row) => row.direction === 'OUTGOING').length).toBe(8);
    expect(catalog.filter((row) => row.direction === 'INCOMING').length).toBe(9);
  });

  it('has unique codes and unique ids', () => {
    expect(new Set(catalog.map((row) => row.code)).size).toBe(17);
    expect(new Set(catalog.map((row) => row.id)).size).toBe(17);
  });

  it('reproduces a known id from fiscal.seed.ts, proving the recomputation helper is correct', () => {
    expect(uuidV5('fiscal', NAMESPACE)).toBe('56aa2e75-f3b6-55d1-b073-3fb2cb493b12');
  });

  it('recomputes every literal id from its code (uuidv5, not copied)', () => {
    for (const row of catalog) {
      expect(row.id).toBe(uuidV5(`businessPartnerPortal.paymentMethod.${row.code}`, NAMESPACE));
    }
  });

  it('sorts 1..N inside each direction group, in listed order', () => {
    for (const direction of ['OUTGOING', 'INCOMING']) {
      const sorts = catalog.filter((row) => row.direction === direction).map((row) => row.sort);
      expect(sorts).toEqual(sorts.map((_, index) => index + 1));
    }
  });

  it('never carries an externalId and every row is described in English', () => {
    for (const row of catalog) {
      expect('externalId' in row).toBe(false);
      expect(row.name.length).toBeGreaterThan(0);
      expect(row.description.length).toBeGreaterThan(0);
    }
  });

  it('names the country in the description of every local method', () => {
    expect(byCode('CONFIRMING_OUT')?.description).toMatch(/Spain/);
    expect(byCode('RIBA_IN')?.description).toMatch(/Italy/);
    expect(byCode('MULTIBANCO_IN')?.description).toMatch(/Portugal/);
    expect(byCode('SEPA_CREDIT_TRANSFER_OUT')?.description).toMatch(/Spain.*Portugal.*Italy/);
  });

  it('pins type and boolean flags literally per row', () => {
    const shape = catalog.map((row) => [
      row.code,
      row.direction,
      row.type,
      row.isAccountNumberRequired,
      row.isRoutingInfoRequired,
      row.isRecurringSupported,
    ]);

    expect(shape).toEqual([
      ['SEPA_CREDIT_TRANSFER_OUT', 'OUTGOING', 'ELECTRONIC', true, false, false],
      ['INTERNATIONAL_WIRE_OUT', 'OUTGOING', 'WIRE', true, true, false],
      ['CONFIRMING_OUT', 'OUTGOING', 'ELECTRONIC', true, false, false],
      ['SEPA_DIRECT_DEBIT_OUT', 'OUTGOING', 'DIRECT_DEBIT', true, false, true],
      ['CHECK_OUT', 'OUTGOING', 'CHECK', false, false, false],
      ['CARD_OUT', 'OUTGOING', 'CARD', false, false, false],
      ['CASH_OUT', 'OUTGOING', 'CASH', false, false, false],
      ['PAYPAL_OUT', 'OUTGOING', 'DIGITAL_WALLET', false, false, false],
      ['SEPA_DIRECT_DEBIT_IN', 'INCOMING', 'DIRECT_DEBIT', true, false, true],
      ['SEPA_CREDIT_TRANSFER_IN', 'INCOMING', 'ELECTRONIC', true, false, false],
      ['INTERNATIONAL_WIRE_IN', 'INCOMING', 'WIRE', true, true, false],
      ['RIBA_IN', 'INCOMING', 'OTHER', true, false, false],
      ['MULTIBANCO_IN', 'INCOMING', 'ELECTRONIC', false, false, false],
      ['CHECK_IN', 'INCOMING', 'CHECK', false, false, false],
      ['CASH_IN', 'INCOMING', 'CASH', false, false, false],
      ['PAYPAL_IN', 'INCOMING', 'DIGITAL_WALLET', false, false, true],
      ['STRIPE_IN', 'INCOMING', 'OTHER', false, false, true],
    ]);
  });
});
