import { ENGINE_PARAMETERS } from '../../engine-parameters';
import { roundToScale } from './rounding';

describe('roundToScale', () => {
  it('rounds to 4 decimals (scores/multiples family): 0.123456 -> 0.1235', () => {
    expect(roundToScale(0.123456, ENGINE_PARAMETERS.rounding.scoresAndMultiples)).toBe(0.1235);
  });

  it('rounds to 4 decimals (prices family): 190.500049 -> 190.5', () => {
    expect(roundToScale(190.500049, ENGINE_PARAMETERS.rounding.prices)).toBe(190.5);
  });

  it('rounds to 4 decimals (percentages family): 12.34567 -> 12.3457 (5th decimal 7 rounds up)', () => {
    expect(roundToScale(12.34567, ENGINE_PARAMETERS.rounding.percentages)).toBe(12.3457);
  });

  it('leaves an already-rounded value unchanged', () => {
    expect(roundToScale(0.35, ENGINE_PARAMETERS.rounding.scoresAndMultiples)).toBe(0.35);
  });

  it('rounds negative numbers correctly: -0.123456 -> -0.1235', () => {
    expect(roundToScale(-0.123456, ENGINE_PARAMETERS.rounding.scoresAndMultiples)).toBe(-0.1235);
  });
});
