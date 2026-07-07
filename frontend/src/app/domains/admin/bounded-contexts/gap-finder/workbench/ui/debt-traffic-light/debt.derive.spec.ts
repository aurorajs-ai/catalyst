/**
 * TDD spec for `deriveDebtTrafficLight` (spec `report-verdict-header`, "DebtTrafficLight classifies
 * from the backed ratios with a double yardstick"). A `null` netDebtEbitda MUST classify as
 * `unknown`, never a green ("low") dot — that would fabricate a signal the engine never gave.
 */
import '@angular/compiler';
import { deriveDebtTrafficLight } from './debt.derive';

describe('deriveDebtTrafficLight — absolute band', () => {
  it('classifies unknown when netDebtEbitda is null (never defaults to "low")', () => {
    const result = deriveDebtTrafficLight(null, 3);

    expect(result.level).toBe('unknown');
  });

  it('classifies a net-cash / very low ratio as "low"', () => {
    const result = deriveDebtTrafficLight(-0.5, null);

    expect(result.level).toBe('low');
  });

  it('classifies a ratio just under the low/normal boundary as "low"', () => {
    const result = deriveDebtTrafficLight(2, null);

    expect(result.level).toBe('low');
  });

  it('classifies a ratio just over the low/normal boundary as "normal"', () => {
    const result = deriveDebtTrafficLight(2.1, null);

    expect(result.level).toBe('normal');
  });

  it('classifies a ratio at the normal/elevated boundary as "normal"', () => {
    const result = deriveDebtTrafficLight(3.5, null);

    expect(result.level).toBe('normal');
  });

  it('classifies a ratio just over the normal/elevated boundary as "elevated"', () => {
    const result = deriveDebtTrafficLight(3.6, null);

    expect(result.level).toBe('elevated');
  });

  it('classifies a ratio at the elevated/high boundary as "elevated"', () => {
    const result = deriveDebtTrafficLight(5, null);

    expect(result.level).toBe('elevated');
  });

  it('classifies a ratio over the elevated/high boundary as "high"', () => {
    const result = deriveDebtTrafficLight(5.1, null);

    expect(result.level).toBe('high');
  });
});

describe('deriveDebtTrafficLight — relative-to-peers yardstick', () => {
  it('flags "above" when netDebtEbitda exceeds the peer median by more than the turn threshold', () => {
    // peerMedian=3, threshold=1 turn (engine-parameters.ts debtPenalty.thresholdOverPeerMedian) ->
    // anything > 4 is "above".
    const result = deriveDebtTrafficLight(4.5, 3);

    expect(result.relative).toBe('above');
  });

  it('does NOT flag "above" at exactly the threshold boundary (peerMedian + 1)', () => {
    const result = deriveDebtTrafficLight(4, 3);

    expect(result.relative).toBe('inline');
  });

  it('flags "below" when netDebtEbitda is under the peer median by more than the turn threshold', () => {
    const result = deriveDebtTrafficLight(1.5, 3);

    expect(result.relative).toBe('below');
  });

  it('flags "inline" when within one turn of the peer median in either direction', () => {
    const result = deriveDebtTrafficLight(3.2, 3);

    expect(result.relative).toBe('inline');
  });

  it('is independent of the absolute band: "above" peers can still be an absolute "low" band', () => {
    // netDebtEbitda=1.5 is absolute "low" but if peerMedian were -1, it would be > peerMedian+1.
    const result = deriveDebtTrafficLight(1.5, -1);

    expect(result.level).toBe('low');
    expect(result.relative).toBe('above');
  });

  it('classifies relative as "unknown" when peerMedianNetDebtEbitda is null', () => {
    const result = deriveDebtTrafficLight(3, null);

    expect(result.relative).toBe('unknown');
  });

  it('classifies relative as "unknown" when netDebtEbitda itself is null', () => {
    const result = deriveDebtTrafficLight(null, 3);

    expect(result.relative).toBe('unknown');
  });
});
