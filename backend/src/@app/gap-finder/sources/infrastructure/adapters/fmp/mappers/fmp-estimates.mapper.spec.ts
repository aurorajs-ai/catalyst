import analystEstimates from '../__fixtures__/analyst-estimates.json';
import { mapFmpEstimates } from './fmp-estimates.mapper';

describe('mapFmpEstimates', () => {
  it('maps each analyst-estimates row to a CanonicalEstimateVintage stamped with the given estimateDate', () => {
    const result = mapFmpEstimates(analystEstimates, { ticker: 'AAPL' }, 'fmp', '2026-07-05');

    expect(result).toHaveLength(analystEstimates.length);
    result.forEach((vintage, index) => {
      const raw = analystEstimates[index];
      expect(vintage.assetId.ticker).toBe('AAPL');
      expect(vintage.source).toBe('fmp');
      expect(vintage.estimateDate).toBe('2026-07-05');
      expect(vintage.targetFiscalYear).toBe(new Date(raw.date).getUTCFullYear());
      // Rounded to the schema scales — revenue [18,2], eps [12,4]. The real wire carries
      // more decimals (e.g. epsHigh 13.89798) and @ApplySchema rejects them (verified live).
      expect(vintage.revenueEstimate).toBe(Number(raw.revenueAvg.toFixed(2)));
      expect(vintage.revenueEstimateHigh).toBe(Number(raw.revenueHigh.toFixed(2)));
      expect(vintage.revenueEstimateLow).toBe(Number(raw.revenueLow.toFixed(2)));
      expect(vintage.epsEstimate).toBe(Number(raw.epsAvg.toFixed(4)));
      expect(vintage.analystCount).toBe(raw.numAnalystsRevenue);
    });
  });

  it('returns an empty array when the source has no estimates', () => {
    expect(mapFmpEstimates([], { ticker: 'AAPL' }, 'fmp', '2026-07-05')).toEqual([]);
  });
});
