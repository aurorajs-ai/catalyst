import { createHash } from 'node:crypto';

import { BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED } from './business-partner-portal-extraction-field-fixed-seed.data.js';

const NAMESPACE = '3eb6ecd7-2f06-4d41-934c-3f813c96982a';

/**
 * RFC 4122 UUID v5 with `node:crypto` (`uuid` is not a backend dependency). Used ONLY to
 * independently RECOMPUTE the literal ids of the seed data from scope and code.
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

const seed = BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED;
const codesOf = (scope: string) => seed.filter((row) => row.scope === scope).map((row) => row.code);

describe('business-partner-portal extraction-field fixed seed data', () => {
  it('has exactly the 17 HEADER codes the mapping reads from the document', () => {
    expect(codesOf('HEADER')).toEqual([
      'supplierLegalName',
      'supplierTin',
      'supplierAddressLine1',
      'supplierAddressLine2',
      'supplierCity',
      'supplierPostalCode',
      'supplierProvince',
      'supplierCountryCode',
      'legalEntityTin',
      'supplierInvoiceNumber',
      'originalSupplierInvoiceNumber',
      'invoiceDate',
      'dueDate',
      'currencyCode',
      'subtotal',
      'taxAmount',
      'totalAmount',
    ]);
  });

  it('has exactly the 4 LINE codes the mapping reads from the document', () => {
    expect(codesOf('LINE')).toEqual(['description', 'quantity', 'unitPrice', 'positionTotal']);
  });

  it('leaves out the values the pipeline computes or resolves', () => {
    const header = codesOf('HEADER');
    const line = codesOf('LINE');

    for (const excluded of ['discountAmount', 'paidAmount', 'legalEntityId']) {
      expect(header).not.toContain(excluded);
    }
    for (const excluded of ['positionNumber', 'discountPercent', 'discountAmount', 'subtotal']) {
      expect(line).not.toContain(excluded);
    }
  });

  it('has FIXED origin and a null context on every row', () => {
    expect(seed).toHaveLength(21);
    for (const row of seed) {
      expect(row.origin).toBe('FIXED');
      expect(row.context).toBeNull();
    }
  });

  it('reproduces a known id from fiscal.seed.ts, proving the recomputation helper is correct', () => {
    expect(uuidV5('fiscal', NAMESPACE)).toBe('56aa2e75-f3b6-55d1-b073-3fb2cb493b12');
  });

  it('recomputes every literal id from its scope and code (uuidv5, not copied) and keeps them unique', () => {
    for (const row of seed) {
      expect(row.id).toBe(
        uuidV5(`businessPartnerPortal.extractionField.${row.scope}.${row.code}`, NAMESPACE),
      );
    }
    expect(new Set(seed.map((row) => row.id)).size).toBe(21);
  });
});
