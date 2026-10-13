import { formatKilosPerHour } from './kilos-per-hour.pipe';

describe('formatKilosPerHour', () => {
  it('should return empty string when grams is nullish or NaN', () => {
    expect(formatKilosPerHour(null, 3600)).toBe('');
    expect(formatKilosPerHour(undefined, 3600)).toBe('');
    expect(formatKilosPerHour(Number.NaN, 3600)).toBe('');
  });

  it('should return empty string when seconds is nullish, NaN, zero or negative (÷0 guard)', () => {
    expect(formatKilosPerHour(1000, null)).toBe('');
    expect(formatKilosPerHour(1000, undefined)).toBe('');
    expect(formatKilosPerHour(1000, Number.NaN)).toBe('');
    expect(formatKilosPerHour(1000, 0)).toBe('');
    expect(formatKilosPerHour(1000, -10)).toBe('');
  });

  it('should compute kg/h = grams * 3.6 / seconds', () => {
    // 1000g in 3600s (1h) => 1 kg/h
    expect(formatKilosPerHour(1000, 3600)).toBe('1');
  });

  it('should format with default 2 decimals and comma separator', () => {
    // 5000g in 1800s (30 min) => 10 kg/h
    expect(formatKilosPerHour(5000, 1800)).toBe('10');
    // 1234g in 1000s => 4.4424 kg/h -> rounds to 4,44
    expect(formatKilosPerHour(1234, 1000)).toBe('4,44');
  });

  it('should use a dot separator when requested', () => {
    expect(formatKilosPerHour(1234, 1000, 2, '.')).toBe('4.44');
  });

  it('should keep trailing zeros when stripTrailingZeros is false', () => {
    expect(formatKilosPerHour(1000, 3600, 2, ',', false)).toBe('1,00');
  });
});
