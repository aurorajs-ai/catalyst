import {
  DIMENSION_FILTER_OPERATORS,
  MEASURE_FILTER_OPERATORS,
  REPORT_FILTER_OPERATORS,
} from './report-filter-operators.js';
import type { ReportExpressionTarget, ReportIntervalTarget } from './report-cube.types.js';

const context = { cubeKey: 'test.cube', filterId: 'test_filter' };

const expressionTarget: ReportExpressionTarget = { kind: 'expression', sql: 'evt.status' };
const intervalTarget: ReportIntervalTarget = {
  kind: 'interval',
  startSql: 'evt.start_at',
  endSql: 'evt.end_at',
};

describe('REPORT_FILTER_OPERATORS', () => {
  describe('eq', () => {
    const entry = REPORT_FILTER_OPERATORS['eq'];

    it('accepts only expression targets', () => {
      expect(entry.targetKinds).toEqual(['expression']);
    });

    it('accepts exactly one of text/number/boolean', () => {
      expect(() => entry.assertValue({ text: 'active' }, context)).not.toThrow();
      expect(() => entry.assertValue({ number: 5 }, context)).not.toThrow();
      expect(() => entry.assertValue({ boolean: true }, context)).not.toThrow();
    });

    it('rejects a value with no scalar field set', () => {
      expect(() => entry.assertValue({}, context)).toThrow(/test_filter/);
    });

    it('rejects a value with more than one scalar field set', () => {
      expect(() => entry.assertValue({ text: 'x', number: 1 }, context)).toThrow(/test_filter/);
    });

    it('compiles "(<sql>) = $<k>" and binds the value under the bind key', () => {
      const predicate = entry.compile(expressionTarget, { text: 'active' }, 'filter_0');
      expect(predicate.sql).toBe('(evt.status) = $filter_0');
      expect(predicate.binds).toEqual({ filter_0: 'active' });
    });
  });

  describe('gte', () => {
    const entry = REPORT_FILTER_OPERATORS['gte'];

    it('accepts only expression targets', () => {
      expect(entry.targetKinds).toEqual(['expression']);
    });

    it('accepts a finite number', () => {
      expect(() => entry.assertValue({ number: 5 }, context)).not.toThrow();
    });

    it('rejects a non-finite number', () => {
      expect(() => entry.assertValue({ number: Infinity }, context)).toThrow(/test_filter/);
      expect(() => entry.assertValue({ number: Number.NaN }, context)).toThrow(/test_filter/);
    });

    it('rejects a value with no number field', () => {
      expect(() => entry.assertValue({ text: '5' }, context)).toThrow(/test_filter/);
    });

    it('compiles "(<sql>) >= $<k>" and binds the numeric value', () => {
      const predicate = entry.compile(expressionTarget, { number: 5 }, 'filter_1');
      expect(predicate.sql).toBe('(evt.status) >= $filter_1');
      expect(predicate.binds).toEqual({ filter_1: 5 });
    });
  });

  describe('within', () => {
    const entry = REPORT_FILTER_OPERATORS['within'];

    it('accepts only interval targets', () => {
      expect(entry.targetKinds).toEqual(['interval']);
    });

    it('accepts from/to ISO-8601 instants with an explicit offset', () => {
      expect(() =>
        entry.assertValue(
          { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
          context,
        ),
      ).not.toThrow();
    });

    it('rejects a date-only value (no time component)', () => {
      expect(() =>
        entry.assertValue({ from: '2026-09-01', to: '2026-09-08T00:00:00.000Z' }, context),
      ).toThrow(/test_filter/);
    });

    it('rejects a missing "to"', () => {
      expect(() => entry.assertValue({ from: '2026-09-01T00:00:00.000Z' }, context)).toThrow(
        /test_filter/,
      );
    });

    it('rejects extra fields beyond from/to', () => {
      expect(() =>
        entry.assertValue(
          {
            from: '2026-09-01T00:00:00.000Z',
            to: '2026-09-08T00:00:00.000Z',
            text: 'unexpected',
          },
          context,
        ),
      ).toThrow(/test_filter/);
    });

    it('compiles a half-open interval containment predicate with distinct _from/_to bind keys', () => {
      const predicate = entry.compile(
        intervalTarget,
        { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        'filter_2',
      );
      expect(predicate.sql).toBe(
        '(evt.start_at) >= $filter_2_from AND (evt.end_at) < $filter_2_to',
      );
      expect(predicate.binds).toEqual({
        filter_2_from: '2026-09-01T00:00:00.000Z',
        filter_2_to: '2026-09-08T00:00:00.000Z',
      });
    });
  });

  describe('A value carrying SQL is only ever bound (injection safety)', () => {
    it('never interpolates the eq value into the compiled SQL text', () => {
      const hostileValue = "x'; DROP TABLE iam_account; --";
      const predicate = REPORT_FILTER_OPERATORS['eq'].compile(
        expressionTarget,
        { text: hostileValue },
        'filter_3',
      );
      expect(predicate.sql).not.toContain(hostileValue);
      expect(predicate.binds['filter_3']).toBe(hostileValue);
    });
  });

  describe('operator groupings', () => {
    it('DIMENSION_FILTER_OPERATORS is exactly [eq]', () => {
      expect(DIMENSION_FILTER_OPERATORS).toEqual(['eq']);
    });

    it('MEASURE_FILTER_OPERATORS is exactly [gte]', () => {
      expect(MEASURE_FILTER_OPERATORS).toEqual(['gte']);
    });
  });
});
