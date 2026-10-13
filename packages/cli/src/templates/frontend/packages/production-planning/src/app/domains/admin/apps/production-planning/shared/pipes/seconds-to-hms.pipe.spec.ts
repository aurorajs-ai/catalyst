import { formatSecondsAsHms } from './seconds-to-hms.pipe';

describe('formatSecondsAsHms', () => {
  it('should return 00:00:00 for null/undefined/NaN/negative', () => {
    expect(formatSecondsAsHms(null)).toBe('00:00:00');
    expect(formatSecondsAsHms(undefined)).toBe('00:00:00');
    expect(formatSecondsAsHms(Number.NaN)).toBe('00:00:00');
    expect(formatSecondsAsHms(-5)).toBe('00:00:00');
  });

  it('should format zero as 00:00:00', () => {
    expect(formatSecondsAsHms(0)).toBe('00:00:00');
  });

  it('should format seconds under a minute', () => {
    expect(formatSecondsAsHms(45)).toBe('00:00:45');
  });

  it('should format minutes and seconds', () => {
    expect(formatSecondsAsHms(125)).toBe('00:02:05');
  });

  it('should format hours, minutes and seconds', () => {
    expect(formatSecondsAsHms(3661)).toBe('01:01:01');
  });

  it('should floor fractional seconds', () => {
    expect(formatSecondsAsHms(59.9)).toBe('00:00:59');
  });

  it('should not roll over into days for large values (hours grow unbounded)', () => {
    expect(formatSecondsAsHms(90000)).toBe('25:00:00');
  });
});
