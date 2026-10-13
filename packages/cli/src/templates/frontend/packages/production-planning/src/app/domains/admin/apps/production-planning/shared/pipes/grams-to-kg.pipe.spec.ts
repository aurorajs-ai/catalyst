import { formatGramsAsKilograms, kilogramsLabel } from './grams-to-kg.pipe';

describe('kilogramsLabel', () => {
  it('appends the "Kg" unit', () => {
    expect(kilogramsLabel(1500)).toBe('1,5 Kg');
  });

  it('treats zero as a real measurement, not as missing data', () => {
    expect(kilogramsLabel(0)).toBe('0 Kg');
  });

  it('falls back to the empty string by default for null/undefined', () => {
    expect(kilogramsLabel(null)).toBe('');
    expect(kilogramsLabel(undefined)).toBe('');
  });

  it('uses the caller-provided empty marker', () => {
    expect(kilogramsLabel(null, { empty: '—' })).toBe('—');
  });
});

describe('formatGramsAsKilograms', () => {
  it('should return empty string for null/undefined/NaN', () => {
    expect(formatGramsAsKilograms(null)).toBe('');
    expect(formatGramsAsKilograms(undefined)).toBe('');
    expect(formatGramsAsKilograms(Number.NaN)).toBe('');
  });

  it('should convert grams to kilograms with default comma separator', () => {
    expect(formatGramsAsKilograms(1500)).toBe('1,5');
  });

  it('should strip a whole-number result down to the integer', () => {
    expect(formatGramsAsKilograms(1000)).toBe('1');
  });

  it('should use a dot separator when requested', () => {
    expect(formatGramsAsKilograms(1500, 3, '.')).toBe('1.5');
  });

  it('should keep trailing zeros when stripTrailingZeros is false', () => {
    expect(formatGramsAsKilograms(1500, 3, ',', false)).toBe('1,500');
  });

  it('should round to the requested decimals', () => {
    expect(formatGramsAsKilograms(1234, 1)).toBe('1,2');
  });

  it('should format zero grams as "0"', () => {
    expect(formatGramsAsKilograms(0)).toBe('0');
  });
});
