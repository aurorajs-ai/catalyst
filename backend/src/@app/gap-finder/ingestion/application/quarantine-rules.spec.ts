import { CanonicalAnnualFinancials } from '@app/gap-finder/sources/domain';
import implausibleMagnitude from '../../sources/infrastructure/adapters/fmp/__fixtures__/quarantine/implausible-magnitude.json';
import magnitudeJump from '../../sources/infrastructure/adapters/fmp/__fixtures__/quarantine/magnitude-jump.json';
import missingCriticalField from '../../sources/infrastructure/adapters/fmp/__fixtures__/quarantine/missing-critical-field.json';
import nonContiguousYears from '../../sources/infrastructure/adapters/fmp/__fixtures__/quarantine/non-contiguous-years.json';
import { findQuarantineViolations, QUARANTINE_RULE } from './quarantine-rules';

function buildRow(overrides: Partial<CanonicalAnnualFinancials>): CanonicalAnnualFinancials {
  return {
    assetId: { ticker: 'AAPL' },
    fiscalYear: 2022,
    filingDate: '2023-01-20',
    source: 'fmp',
    revenue: 200_000_000_000,
    ebitda: 60_000_000_000,
    ...overrides,
  };
}

describe('findQuarantineViolations', () => {
  it('flags no violation for a clean, contiguous, plausibly-growing series', () => {
    const validSeries: CanonicalAnnualFinancials[] = [
      buildRow({ fiscalYear: 2021, filingDate: '2022-01-20', revenue: 180_000_000_000 }),
      buildRow({ fiscalYear: 2022, filingDate: '2023-01-20', revenue: 200_000_000_000 }),
      buildRow({ fiscalYear: 2023, filingDate: '2024-01-20', revenue: 220_000_000_000 }),
    ];

    expect(findQuarantineViolations(validSeries)).toEqual([]);
  });

  it('a fiscal-year gap yields ONE informational NON_CONTIGUOUS_SERIES violation that excludes NO row', () => {
    const violations = findQuarantineViolations(nonContiguousYears as CanonicalAnnualFinancials[]);

    expect(violations).toHaveLength(1);
    expect(violations[0].ruleViolated).toBe(QUARANTINE_RULE.NON_CONTIGUOUS_SERIES);
    expect(violations[0].excludedFiscalYear).toBeUndefined();
    expect(violations[0].source).toBe('fmp');
    expect(violations[0].payload).toMatchObject({
      ticker: 'AAPL',
      gaps: [{ from: 2020, to: 2022 }],
    });
  });

  it('[2018, 2020, 2021]: one informational gap notice, all three years stay persistable (F5)', () => {
    const series: CanonicalAnnualFinancials[] = [
      buildRow({ fiscalYear: 2018, filingDate: '2019-01-20', revenue: 150_000_000_000 }),
      buildRow({ fiscalYear: 2020, filingDate: '2021-01-20', revenue: 180_000_000_000 }),
      buildRow({ fiscalYear: 2021, filingDate: '2022-01-20', revenue: 200_000_000_000 }),
    ];

    const violations = findQuarantineViolations(series);

    expect(violations).toHaveLength(1);
    expect(violations[0].ruleViolated).toBe(QUARANTINE_RULE.NON_CONTIGUOUS_SERIES);
    expect(violations.every((violation) => violation.excludedFiscalYear === undefined)).toBe(true);
  });

  it('flags MAGNITUDE_JUMP on a >10x year-over-year revenue jump, excluding that year', () => {
    // Fixture: 2021=20e9, 2022=240e9 (12x — excluded), 2023=250e9. Under the G4b cascade,
    // 2023 is ALSO flagged: vs the last clean row (2021) it is a 12.5x jump — the spike
    // never becomes the comparison baseline.
    const violations = findQuarantineViolations(magnitudeJump as CanonicalAnnualFinancials[]);

    expect(violations).toHaveLength(2);
    expect(violations[0]).toMatchObject({
      excludedFiscalYear: 2022,
      ruleViolated: QUARANTINE_RULE.MAGNITUDE_JUMP,
    });
    expect(violations[1]).toMatchObject({
      excludedFiscalYear: 2023,
      ruleViolated: QUARANTINE_RULE.MAGNITUDE_JUMP,
    });
  });

  it('flags MISSING_CRITICAL_FIELD when revenue is absent, excluding that year', () => {
    const violations = findQuarantineViolations(
      missingCriticalField as CanonicalAnnualFinancials[],
    );

    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({
      excludedFiscalYear: 2022,
      ruleViolated: QUARANTINE_RULE.MISSING_CRITICAL_FIELD,
    });
  });

  it('flags IMPLAUSIBLE_MAGNITUDE when revenue is not a valid economic value (negative)', () => {
    const violations = findQuarantineViolations(
      implausibleMagnitude as CanonicalAnnualFinancials[],
    );

    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({
      excludedFiscalYear: 2022,
      ruleViolated: QUARANTINE_RULE.IMPLAUSIBLE_MAGNITUDE,
    });
  });

  it('a year violating BOTH a row rule and the jump rule surfaces exactly ONE violation — first match wins (F1)', () => {
    // 2022 is implausible (negative) AND a >10x downward jump vs 2021 — the old code emitted
    // two quarantine entries for the same excluded row, inflating every count.
    const series: CanonicalAnnualFinancials[] = [
      buildRow({ fiscalYear: 2021, filingDate: '2022-01-20', revenue: 100_000_000_000 }),
      buildRow({ fiscalYear: 2022, filingDate: '2023-01-20', revenue: -50_000_000_000 }),
      buildRow({ fiscalYear: 2023, filingDate: '2024-01-20', revenue: 110_000_000_000 }),
    ];

    const violations = findQuarantineViolations(series);

    const violationsFor2022 = violations.filter(
      (violation) => violation.excludedFiscalYear === 2022,
    );
    expect(violationsFor2022).toHaveLength(1);
    expect(violationsFor2022[0].ruleViolated).toBe(QUARANTINE_RULE.IMPLAUSIBLE_MAGNITUDE);
    // No duplicate entry for the same year under a second rule.
    expect(violations).toHaveLength(1);
  });

  it('a single row can only surface one row-level violation (first match wins)', () => {
    const row = buildRow({ fiscalYear: 2022, revenue: undefined });
    const violations = findQuarantineViolations([row]);

    expect(violations).toHaveLength(1);
    expect(violations[0].ruleViolated).toBe(QUARANTINE_RULE.MISSING_CRITICAL_FIELD);
  });

  it('the jump check compares against the last NON-excluded row — a persisted spike does not launder its successors (G4b)', () => {
    // 2022 spikes 20x vs 2021 and is excluded. 2023 stays at spike level: vs the excluded
    // 2022 it looks flat (1.05x), but vs the last CLEAN row (2021) it is a 21x jump and must
    // also be flagged — comparing against the excluded neighbour would let it through.
    const series: CanonicalAnnualFinancials[] = [
      buildRow({ fiscalYear: 2021, filingDate: '2022-01-20', revenue: 100 }),
      buildRow({ fiscalYear: 2022, filingDate: '2023-01-20', revenue: 2000 }),
      buildRow({ fiscalYear: 2023, filingDate: '2024-01-20', revenue: 2100 }),
    ];

    const violations = findQuarantineViolations(series);

    expect(violations).toHaveLength(2);
    expect(violations.map((violation) => violation.excludedFiscalYear).sort()).toEqual([
      2022, 2023,
    ]);
    expect(
      violations.every((violation) => violation.ruleViolated === QUARANTINE_RULE.MAGNITUDE_JUMP),
    ).toBe(true);
  });
});
