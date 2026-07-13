import { computeLatentPnl } from './latent-pnl';

describe('computeLatentPnl', () => {
  it('computes signed latent P/L and percentage for a gain', () => {
    const result = computeLatentPnl(40, 100, 44);

    expect(result).toEqual({ latentPnl: 400, latentPnlPct: 10 });
  });

  it('computes signed (negative) latent P/L and percentage for a loss', () => {
    const result = computeLatentPnl(40, 100, 36);

    expect(result?.latentPnl).toBeCloseTo(-400, 5);
    expect(result?.latentPnlPct).toBeCloseTo(-10, 5);
  });

  it('returns null when the live quote is unavailable — never fabricates a P/L', () => {
    expect(computeLatentPnl(40, 100, null)).toBeNull();
  });
});
