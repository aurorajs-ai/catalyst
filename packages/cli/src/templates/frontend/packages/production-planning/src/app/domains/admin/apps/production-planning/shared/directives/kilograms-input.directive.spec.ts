import { gramsToKilogramsInputValue, kilogramsInputValueToGrams } from './kilograms-input.directive';

describe('kilogramsInputValueToGrams', () => {
  it('should return null for empty string', () => {
    expect(kilogramsInputValueToGrams('')).toBeNull();
  });

  it('should return null for a non-numeric string', () => {
    expect(kilogramsInputValueToGrams('abc')).toBeNull();
  });

  it('should convert kilograms (string) to whole grams', () => {
    expect(kilogramsInputValueToGrams('1.5')).toBe(1500);
  });

  it('should round to the nearest gram to avoid float artefacts', () => {
    // 0.1 * 1000 === 100.00000000000001 in IEEE754 — must round cleanly.
    expect(kilogramsInputValueToGrams('0.1')).toBe(100);
    expect(kilogramsInputValueToGrams('2.0005')).toBe(2001); // 2000.5 -> rounds to 2001 (banker's? no, round-half-up)
  });

  it('should handle zero', () => {
    expect(kilogramsInputValueToGrams('0')).toBe(0);
  });
});

describe('gramsToKilogramsInputValue', () => {
  it('should return empty string for null/undefined/NaN grams', () => {
    expect(gramsToKilogramsInputValue(null)).toBe('');
    expect(gramsToKilogramsInputValue(undefined)).toBe('');
    expect(gramsToKilogramsInputValue(Number.NaN)).toBe('');
  });

  it('should convert grams to a kilograms numeric string', () => {
    expect(gramsToKilogramsInputValue(1500)).toBe('1.5');
    expect(gramsToKilogramsInputValue(1000)).toBe('1');
    expect(gramsToKilogramsInputValue(0)).toBe('0');
  });
});
