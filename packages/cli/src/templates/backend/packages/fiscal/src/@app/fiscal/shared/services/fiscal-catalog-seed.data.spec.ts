/**
 * No fiscal position may become eligible for two
 * taxes that share country, territory, scope and percentage — a reviewer (or a future
 * automated matcher, T-148) could not tell them apart — except a documented known case.
 *
 * PASS_THROUGH is excluded from the comparison: `tax.aurora.yaml`'s own category
 * description says it sits "outside the taxable base" — it is not a percentage-of-the-base
 * tax at all, so it structurally never competes with a real rate for matching purposes (this
 * is why every country's 0% PASS_THROUGH row can coexist with that country's 0% EXEMPT_VAT /
 * INTRA_COMMUNITY / REVERSE_CHARGE / IMPORT_SERVICES / EXPORT row under the same position).
 */
import { createHash } from 'node:crypto';

import {
  FISCAL_CATALOG_POSITIONS,
  FISCAL_CATALOG_TAX_GROUPS,
  FISCAL_CATALOG_TAXES,
} from './fiscal-catalog-seed.data.js';

const FISCAL_NAMESPACE = '3eb6ecd7-2f06-4d41-934c-3f813c96982a';

/**
 * RFC 4122 UUID v5, implemented from scratch with `node:crypto` (no `uuid` dependency): SHA-1
 * over the namespace's 16 raw bytes followed by the name's UTF-8 bytes, then the version
 * nibble (byte 6) and variant bits (byte 8) are stamped onto the first 16 hash bytes. Used ONLY
 * to independently RECOMPUTE the literal ids in `fiscal-catalog-seed.data.ts` from their codes —
 * if a literal ever drifts from what this formula produces, the test using it fails.
 */
function uuidV5(name: string, namespace: string): string {
  const namespaceBytes = Buffer.from(namespace.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1').update(namespaceBytes).update(Buffer.from(name, 'utf8')).digest();

  const bytes = hash.subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant (10xx)

  const hex = bytes.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

/**
 * The single documented exception (task's "Data" section): IGIC zero-rate (`STANDARD_VAT`,
 * `ES_CN_IGIC_0_<side>`) vs IGIC exempt (`EXEMPT_VAT`, `ES_CN_IGIC_EXEMPT_<side>`), same side.
 * Checks the EXACT pair of colliding codes, not just "same territory and percentage" — a
 * looser check would also excuse a third category that happened to collide on 0%. Any other
 * pair, or a triple, fails.
 */
const KNOWN_EXCEPTION_CODE_PAIRS = new Set([
  ['ES_CN_IGIC_0_P', 'ES_CN_IGIC_EXEMPT_P'].sort().join('|'),
  ['ES_CN_IGIC_0_S', 'ES_CN_IGIC_EXEMPT_S'].sort().join('|'),
]);

function isKnownException(codes: string[]): boolean {
  if (codes.length !== 2) return false;
  return KNOWN_EXCEPTION_CODE_PAIRS.has([...codes].sort().join('|'));
}

describe('fiscal catalog seed data — no ambiguous percentage per position', () => {
  it('every fiscal position code referenced by a tax exists in FISCAL_CATALOG_POSITIONS', () => {
    const knownPositionCodes = new Set(FISCAL_CATALOG_POSITIONS.map((p) => p.code));

    for (const tax of FISCAL_CATALOG_TAXES) {
      for (const positionCode of tax.positionCodes) {
        expect(knownPositionCodes.has(positionCode)).toBe(true);
      }
    }
  });

  it('has no two taxes sharing country+territory+scope+percentage for the same position, beyond the documented exception', () => {
    // bucketKey (positionCode|country|territory|scope) -> percentage -> tax codes sharing it
    const buckets = new Map<string, Map<number, string[]>>();

    for (const tax of FISCAL_CATALOG_TAXES) {
      if (tax.category === 'PASS_THROUGH') continue;

      for (const positionCode of tax.positionCodes) {
        const key = [
          positionCode,
          tax.countryIso3166Alpha2,
          tax.administrativeAreaLevel1Code ?? '-',
          tax.scope,
        ].join('|');

        const byPercentage = buckets.get(key) ?? new Map<number, string[]>();
        const codes = byPercentage.get(tax.percentage) ?? [];
        codes.push(tax.code);
        byPercentage.set(tax.percentage, codes);
        buckets.set(key, byPercentage);
      }
    }

    const undocumentedCollisions: string[] = [];

    for (const [key, byPercentage] of buckets) {
      for (const [percentage, codes] of byPercentage) {
        if (codes.length < 2) continue;
        if (isKnownException(codes)) continue;

        undocumentedCollisions.push(`${key}|${percentage}% -> ${codes.join(', ')}`);
      }
    }

    expect(undocumentedCollisions).toEqual([]);
  });

  it('keeps exactly the documented Canary Islands zero-rate/exempt collision', () => {
    const canaryZeroRateCodes = FISCAL_CATALOG_TAXES.filter(
      (tax) =>
        tax.administrativeAreaLevel1Code === 'ES-CN' &&
        tax.percentage === 0 &&
        (tax.category === 'STANDARD_VAT' || tax.category === 'EXEMPT_VAT'),
    ).map((tax) => tax.code);

    // 2 categories x 2 scopes = 4 codes tied at 0% for the Canary Islands.
    expect(canaryZeroRateCodes.sort()).toEqual(
      ['ES_CN_IGIC_0_P', 'ES_CN_IGIC_0_S', 'ES_CN_IGIC_EXEMPT_P', 'ES_CN_IGIC_EXEMPT_S'].sort(),
    );
  });
});

/**
 * The tests above check a STRUCTURAL property (no ambiguous percentage collision) by deriving
 * their expectations from `FISCAL_CATALOG_TAXES` itself — they stay green even if a change drops
 * PASS_THROUGH from NATIONAL_COMPANY, moves IRPF to sales, or drops Italy's 5% rate, as long as
 * that change does not also introduce a NEW collision. Every assertion below is instead a
 * LITERAL written in this file, independent of the data, so each one of those specific changes
 * fails on its own.
 */
describe('fiscal catalog seed data — literal pins', () => {
  const EXPECTED_POSITION_CODES_BY_CATEGORY: Record<string, string[]> = {
    STANDARD_VAT: [
      'NATIONAL_COMPANY',
      'PROFESSIONAL_WITH_WITHHOLDING',
      'LANDLORD_WITH_WITHHOLDING',
      'NATIONAL_CONSUMER',
      'RETAILER_EQUIVALENCE_SURCHARGE',
    ],
    EXEMPT_VAT: ['NATIONAL_COMPANY', 'PROFESSIONAL_WITH_WITHHOLDING', 'NATIONAL_CONSUMER'],
    INTRA_COMMUNITY: ['INTRA_COMMUNITY_COMPANY'],
    REVERSE_CHARGE: ['NATIONAL_COMPANY_REVERSE_CHARGE'],
    EQUIVALENCE_SURCHARGE: ['RETAILER_EQUIVALENCE_SURCHARGE'],
    WITHHOLDING: ['PROFESSIONAL_WITH_WITHHOLDING'],
    RENTAL_WITHHOLDING: ['LANDLORD_WITH_WITHHOLDING'],
    PASS_THROUGH: [
      'NATIONAL_COMPANY',
      'NATIONAL_COMPANY_REVERSE_CHARGE',
      'INTRA_COMMUNITY_COMPANY',
      'EXTRA_COMMUNITY_COMPANY',
      'PROFESSIONAL_WITH_WITHHOLDING',
    ],
    EXPORT: ['EXTRA_COMMUNITY_COMPANY', 'EXTRA_COMMUNITY_CONSUMER'],
    IMPORT_SERVICES: ['EXTRA_COMMUNITY_COMPANY'],
  };

  it('pins the category → position-codes table literally, for every row of that category', () => {
    for (const [category, expectedPositionCodes] of Object.entries(
      EXPECTED_POSITION_CODES_BY_CATEGORY,
    )) {
      const rowsOfCategory = FISCAL_CATALOG_TAXES.filter((tax) => tax.category === category);
      // Sanity: the category must actually appear in the data, or this pin is vacuous.
      expect(rowsOfCategory.length).toBeGreaterThan(0);

      for (const row of rowsOfCategory) {
        expect(row.positionCodes).toEqual(expectedPositionCodes);
      }
    }
  });

  function scopesOf(category: string): string[] {
    return [
      ...new Set(
        FISCAL_CATALOG_TAXES.filter((tax) => tax.category === category).map((tax) => tax.scope),
      ),
    ];
  }

  it('pins WITHHOLDING, RENTAL_WITHHOLDING and IMPORT_SERVICES as purchases-only', () => {
    expect(scopesOf('WITHHOLDING')).toEqual(['PURCHASES']);
    expect(scopesOf('RENTAL_WITHHOLDING')).toEqual(['PURCHASES']);
    expect(scopesOf('IMPORT_SERVICES')).toEqual(['PURCHASES']);
  });

  it('pins EQUIVALENCE_SURCHARGE and EXPORT as sales-only', () => {
    expect(scopesOf('EQUIVALENCE_SURCHARGE')).toEqual(['SALES']);
    expect(scopesOf('EXPORT')).toEqual(['SALES']);
  });

  function ratesOf(predicate: (tax: (typeof FISCAL_CATALOG_TAXES)[number]) => boolean): number[] {
    return [...new Set(FISCAL_CATALOG_TAXES.filter(predicate).map((tax) => tax.percentage))].sort(
      (a, b) => a - b,
    );
  }

  it('pins the literal standard-rate list per country/territory', () => {
    expect(
      ratesOf(
        (tax) =>
          tax.countryIso3166Alpha2 === 'ES' &&
          !tax.administrativeAreaLevel1Code &&
          tax.category === 'STANDARD_VAT',
      ),
    ).toEqual([4, 10, 21]);
    expect(
      ratesOf(
        (tax) => tax.administrativeAreaLevel1Code === 'ES-CN' && tax.category === 'STANDARD_VAT',
      ),
    ).toEqual([0, 3, 7]);
    expect(
      ratesOf(
        (tax) =>
          tax.countryIso3166Alpha2 === 'PT' &&
          !tax.administrativeAreaLevel1Code &&
          tax.category === 'STANDARD_VAT',
      ),
    ).toEqual([6, 13, 23]);
    expect(
      ratesOf(
        (tax) => tax.administrativeAreaLevel1Code === 'PT-MA' && tax.category === 'STANDARD_VAT',
      ),
    ).toEqual([12, 22]);
    expect(
      ratesOf(
        (tax) => tax.administrativeAreaLevel1Code === 'PT-AC' && tax.category === 'STANDARD_VAT',
      ),
    ).toEqual([4, 9, 16]);
    expect(
      ratesOf((tax) => tax.countryIso3166Alpha2 === 'IT' && tax.category === 'STANDARD_VAT'),
    ).toEqual([4, 5, 10, 22]);
  });

  it('pins the literal withholding/rental/surcharge rate lists per country', () => {
    expect(
      ratesOf((tax) => tax.countryIso3166Alpha2 === 'ES' && tax.category === 'WITHHOLDING'),
    ).toEqual([1, 2, 7, 15]);
    expect(
      ratesOf((tax) => tax.countryIso3166Alpha2 === 'ES' && tax.category === 'RENTAL_WITHHOLDING'),
    ).toEqual([19]);
    expect(
      ratesOf((tax) => tax.countryIso3166Alpha2 === 'PT' && tax.category === 'RENTAL_WITHHOLDING'),
    ).toEqual([25]);
    expect(
      ratesOf((tax) => tax.countryIso3166Alpha2 === 'IT' && tax.category === 'WITHHOLDING'),
    ).toEqual([20]);
    expect(
      ratesOf(
        (tax) => tax.countryIso3166Alpha2 === 'ES' && tax.category === 'EQUIVALENCE_SURCHARGE',
      ),
    ).toEqual([0.5, 1.4, 5.2]);
  });

  it('never seeds the owner-excluded groups, territories or rates', () => {
    expect(FISCAL_CATALOG_TAX_GROUPS.some((group) => group.code === 'IPSI')).toBe(false);
    expect(
      FISCAL_CATALOG_TAXES.some(
        (tax) =>
          tax.administrativeAreaLevel1Code === 'ES-CE' ||
          tax.administrativeAreaLevel1Code === 'ES-ML',
      ),
    ).toBe(false);

    const igicStandardRates = ratesOf(
      (tax) => tax.groupCode === 'IGIC' && tax.category === 'STANDARD_VAT',
    );
    expect(igicStandardRates).not.toContain(9.5);
    expect(igicStandardRates).not.toContain(15);
    expect(igicStandardRates).not.toContain(20);

    // Portugal never gets professional withholding (only rental withholding is seeded for PT).
    expect(
      FISCAL_CATALOG_TAXES.some(
        (tax) => tax.countryIso3166Alpha2 === 'PT' && tax.category === 'WITHHOLDING',
      ),
    ).toBe(false);

    // Madeira: no reduced rate (5% or 4%) alongside its standard 22%/12%.
    const madeiraStandardRates = ratesOf(
      (tax) => tax.administrativeAreaLevel1Code === 'PT-MA' && tax.category === 'STANDARD_VAT',
    );
    expect(madeiraStandardRates).not.toContain(5);
    expect(madeiraStandardRates).not.toContain(4);
  });

  const UUID_V5_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  it('every id is a valid v5 UUID and all 98 are unique', () => {
    const allIds = [
      ...FISCAL_CATALOG_TAX_GROUPS.map((group) => group.id),
      ...FISCAL_CATALOG_POSITIONS.map((position) => position.id),
      ...FISCAL_CATALOG_TAXES.map((tax) => tax.id),
    ];

    for (const id of allIds) {
      expect(id).toMatch(UUID_V5_PATTERN);
    }
    expect(allIds.length).toBe(98);
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it('reproduces a known id from fiscal.seed.ts, proving the recomputation helper itself is correct', () => {
    expect(uuidV5('fiscal', FISCAL_NAMESPACE)).toBe('56aa2e75-f3b6-55d1-b073-3fb2cb493b12');
  });

  it('recomputes every literal id from its code (uuidv5, not copied) and matches exactly', () => {
    for (const group of FISCAL_CATALOG_TAX_GROUPS) {
      expect(group.id).toBe(uuidV5(`fiscal.taxGroup.${group.code}`, FISCAL_NAMESPACE));
    }
    for (const position of FISCAL_CATALOG_POSITIONS) {
      expect(position.id).toBe(uuidV5(`fiscal.position.${position.code}`, FISCAL_NAMESPACE));
    }
    for (const tax of FISCAL_CATALOG_TAXES) {
      expect(tax.id).toBe(uuidV5(`fiscal.tax.${tax.code}`, FISCAL_NAMESPACE));
    }
  });
});
