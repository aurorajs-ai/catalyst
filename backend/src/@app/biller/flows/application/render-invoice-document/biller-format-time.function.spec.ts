import { billerFormatTime } from './biller-format-time.function';

describe('billerFormatTime', () => {
  it('formats hours, minutes and seconds from a stored ISO datetime', () => {
    expect(billerFormatTime('2025-07-10T15:05:00.000Z')).toBe('15:05:00');
  });

  it('prints the recorded clock reading verbatim, with no timezone conversion', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      expect(billerFormatTime('2025-07-10T13:17:00.000Z')).toBe('13:17:00');
    } finally {
      process.env.TZ = originalTz;
    }
  });

  it('throws for a value with no time component', () => {
    expect(() => billerFormatTime('2025-07-10')).toThrow();
  });
});
