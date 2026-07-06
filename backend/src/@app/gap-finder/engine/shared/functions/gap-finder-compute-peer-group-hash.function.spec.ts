import { createHash } from 'crypto';
import { gapFinderComputePeerGroupHash } from './gap-finder-compute-peer-group-hash.function';

describe('gapFinderComputePeerGroupHash', () => {
  it('is stable across insertion order (spec scenario: hash stability)', () => {
    const hashA = gapFinderComputePeerGroupHash(['MSFT', 'GOOGL', 'META']);
    const hashB = gapFinderComputePeerGroupHash(['META', 'MSFT', 'GOOGL']);

    expect(hashA).toBe(hashB);
  });

  it('changes when a peer leaves the composition (spec scenario: hash sensitivity)', () => {
    const full = gapFinderComputePeerGroupHash(['MSFT', 'GOOGL', 'META']);
    const reduced = gapFinderComputePeerGroupHash(['MSFT', 'GOOGL']);

    expect(full).not.toBe(reduced);
  });

  it('produces the sha1 hex of the sorted, comma-joined tickers (hand-pinned against node crypto)', () => {
    // Expected computed HERE with node crypto directly — pins the exact serialization format
    // ("GOOGL,META,MSFT" after sort), so a silent format change breaks visibly.
    const expected = createHash('sha1').update('GOOGL,META,MSFT').digest('hex');

    expect(gapFinderComputePeerGroupHash(['MSFT', 'GOOGL', 'META'])).toBe(expected);
  });

  it('normalizes ticker case so AAPL and aapl produce the same composition', () => {
    expect(gapFinderComputePeerGroupHash(['aapl', 'MSFT'])).toBe(
      gapFinderComputePeerGroupHash(['AAPL', 'msft']),
    );
  });

  it('fits the market_share.peerGroupHash column (varchar 64): sha1 hex is 40 chars', () => {
    expect(gapFinderComputePeerGroupHash(['AAPL'])).toHaveLength(40);
  });
});
