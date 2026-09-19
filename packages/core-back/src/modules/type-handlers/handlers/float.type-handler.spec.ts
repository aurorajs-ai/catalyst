import { FloatTypeHandler } from './float.type-handler.js';

describe('FloatTypeHandler', () => {
  describe('validate', () => {
    it('accepts a number', () => {
      expect(() => FloatTypeHandler.validate!(3.14)).not.toThrow();
    });

    it('accepts an integer-valued number (float has no fractional requirement)', () => {
      expect(() => FloatTypeHandler.validate!(42)).not.toThrow();
    });

    it('throws on non-number', () => {
      expect(() => FloatTypeHandler.validate!('3.14')).toThrow(/expected number/);
    });

    it('throws on NaN', () => {
      expect(() => FloatTypeHandler.validate!(NaN)).toThrow(/expected number/);
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => FloatTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => FloatTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('throws on null/undefined when not nullable', () => {
      expect(() => FloatTypeHandler.validate!(null)).toThrow(/expected number/);
    });

    it('does not enforce precision/scale (unlike decimal — float has no `decimals` option)', () => {
      expect(() =>
        FloatTypeHandler.validate!(3.14159265358979, { decimals: [2, 1] }),
      ).not.toThrow();
    });
  });

  describe('sanitize / format', () => {
    it('defines no sanitize transform — value persists verbatim, mirroring decimal/int', () => {
      expect(FloatTypeHandler.sanitize).toBeUndefined();
    });

    it('defines no format transform', () => {
      expect(FloatTypeHandler.format).toBeUndefined();
    });
  });
});
