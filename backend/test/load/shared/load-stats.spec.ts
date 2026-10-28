import { formatStatsTable, percentile, summarize } from './load-stats.js';

describe('load-stats', () => {
  describe('percentile (nearest-rank)', () => {
    const oneToTen = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    it('returns the value at rank ceil(p/100 * n)', () => {
      expect(percentile(oneToTen, 50)).toBe(5);
      expect(percentile(oneToTen, 95)).toBe(10);
      expect(percentile(oneToTen, 10)).toBe(1);
    });

    it('does not depend on the input order', () => {
      expect(percentile([9, 1, 5, 3, 7, 2, 10, 4, 8, 6], 50)).toBe(5);
    });

    it('does not mutate its input', () => {
      const values = [3, 1, 2];
      percentile(values, 50);
      expect(values).toEqual([3, 1, 2]);
    });

    it('returns the only value of a single-element sample for any percentile', () => {
      expect(percentile([42], 50)).toBe(42);
      expect(percentile([42], 95)).toBe(42);
    });

    it('throws on an empty sample instead of inventing a number', () => {
      expect(() => percentile([], 50)).toThrow(/empty/i);
    });

    it('throws on a percentile outside 0..100', () => {
      expect(() => percentile(oneToTen, 101)).toThrow(/0 and 100/);
      expect(() => percentile(oneToTen, -1)).toThrow(/0 and 100/);
    });
  });

  describe('summarize', () => {
    it('reports count, min, p50, p95 and max', () => {
      const values = Array.from({ length: 100 }, (_, index) => index + 1);

      expect(summarize(values)).toEqual({ count: 100, min: 1, p50: 50, p95: 95, max: 100 });
    });

    it('throws on an empty sample', () => {
      expect(() => summarize([])).toThrow(/empty/i);
    });
  });

  describe('formatStatsTable', () => {
    it('renders one row per label with the figures rounded to one decimal', () => {
      const table = formatStatsTable([
        { label: 'default page', stats: { count: 30, min: 1.04, p50: 12.34, p95: 20, max: 31.99 } },
        { label: 'deep page', stats: { count: 30, min: 2, p50: 3, p95: 4, max: 5 } },
      ]);

      const lines = table.split('\n');
      expect(lines[0]).toMatch(/scenario.*runs.*min.*p50.*p95.*max/i);
      expect(table).toContain('default page');
      expect(table).toContain('12.3');
      expect(table).toContain('32.0');
      expect(table).toContain('deep page');
      expect(lines.filter((line) => line.includes('page'))).toHaveLength(2);
    });
  });
});
