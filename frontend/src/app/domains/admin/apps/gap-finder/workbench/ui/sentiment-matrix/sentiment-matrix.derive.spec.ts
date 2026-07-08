/**
 * TDD spec for `deriveValuationRow` — the verdict (5-enum) -> SentimentMatrix ROW (3-bucket)
 * derivation (V3 report layout, "Matriz valoración × sentimiento"). A `null` verdict (defensive —
 * `study.verdict` is NOT NULL in practice, mirrors `deriveDebtTrafficLight`'s null-handling
 * convention) MUST return `null`, never a fabricated row.
 */
import '@angular/compiler';
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { deriveValuationRow } from './sentiment-matrix.derive';

describe('deriveValuationRow', () => {
  it('maps HIGHLY_OVERVALUED to the "overvalued" row', () => {
    expect(deriveValuationRow(GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED)).toBe('overvalued');
  });

  it('maps OVERVALUED to the "overvalued" row', () => {
    expect(deriveValuationRow(GapFinderStudyVerdictEnum.OVERVALUED)).toBe('overvalued');
  });

  it('maps FAIRLY_VALUED to the "fair" row', () => {
    expect(deriveValuationRow(GapFinderStudyVerdictEnum.FAIRLY_VALUED)).toBe('fair');
  });

  it('maps UNDERVALUED to the "undervalued" row', () => {
    expect(deriveValuationRow(GapFinderStudyVerdictEnum.UNDERVALUED)).toBe('undervalued');
  });

  it('maps HIGHLY_UNDERVALUED to the "undervalued" row', () => {
    expect(deriveValuationRow(GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED)).toBe('undervalued');
  });

  it('returns null for a null verdict (never fabricates a row)', () => {
    expect(deriveValuationRow(null)).toBeNull();
  });
});
