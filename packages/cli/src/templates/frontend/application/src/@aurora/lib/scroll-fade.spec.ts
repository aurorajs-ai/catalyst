import { computeScrollFadeState } from './scroll-fade';

describe('computeScrollFadeState', () => {
  // ── Everything fits (no overflow) ────────────────────────────────────────
  describe('when all content fits in the container (no overflow)', () => {
    it('should return atStart=true and atEnd=true when content exactly fits', () => {
      const result = computeScrollFadeState({ scrollLeft: 0, scrollWidth: 400, clientWidth: 400 });
      expect(result).toEqual({ atStart: true, atEnd: true });
    });

    it('should return atStart=true and atEnd=true when content is smaller than container', () => {
      const result = computeScrollFadeState({ scrollLeft: 0, scrollWidth: 300, clientWidth: 400 });
      expect(result).toEqual({ atStart: true, atEnd: true });
    });
  });

  // ── Scrolled to the start ─────────────────────────────────────────────────
  describe('when scrolled to the very start (overflowing)', () => {
    it('should be atStart=true and atEnd=false', () => {
      const result = computeScrollFadeState({
        scrollLeft: 0,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result).toEqual({ atStart: true, atEnd: false });
    });
  });

  // ── Scrolled to the middle ────────────────────────────────────────────────
  describe('when scrolled to somewhere in the middle', () => {
    it('should be atStart=false and atEnd=false', () => {
      const result = computeScrollFadeState({
        scrollLeft: 200,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result).toEqual({ atStart: false, atEnd: false });
    });
  });

  // ── Scrolled to the end ───────────────────────────────────────────────────
  describe('when scrolled to the very end', () => {
    it('should be atStart=false and atEnd=true', () => {
      const result = computeScrollFadeState({
        scrollLeft: 400,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result).toEqual({ atStart: false, atEnd: true });
    });
  });

  // ── Epsilon tolerance (sub-pixel rounding) ────────────────────────────────
  describe('epsilon boundary: sub-pixel rounding tolerance', () => {
    it('should treat scrollLeft of 0.5 (within epsilon) as atStart', () => {
      const result = computeScrollFadeState({
        scrollLeft: 0.5,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result.atStart).toBe(true);
    });

    it('should treat scrollLeft of 1.5 (outside epsilon) as NOT atStart', () => {
      const result = computeScrollFadeState({
        scrollLeft: 1.5,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result.atStart).toBe(false);
    });

    it('should treat a scrollLeft within 1px of the max as atEnd', () => {
      // max scrollable = scrollWidth(800) - clientWidth(400) = 400
      // scrollLeft = 399.5 — within 1px epsilon of 400 → atEnd=true
      const result = computeScrollFadeState({
        scrollLeft: 399.5,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result.atEnd).toBe(true);
    });

    it('should treat a scrollLeft outside 1px of the max as NOT atEnd', () => {
      // max scrollable = 400; scrollLeft = 398.5 — outside 1px epsilon
      const result = computeScrollFadeState({
        scrollLeft: 398.5,
        scrollWidth: 800,
        clientWidth: 400,
      });
      expect(result.atEnd).toBe(false);
    });
  });
});
