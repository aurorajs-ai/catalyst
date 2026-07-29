import { hexToRgb, hsvToRgb, parseAny, parseHex, rgbToHex, rgbToHsv } from './color-utils';

describe('color-utils', () => {
  // ─── hsvToRgb ────────────────────────────────────────────────────────────

  describe('hsvToRgb()', () => {
    it('should convert red (h=0, s=100, v=100) to RGB(255,0,0)', () => {
      expect(hsvToRgb(0, 100, 100)).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should convert green (h=120, s=100, v=100) to RGB(0,255,0)', () => {
      expect(hsvToRgb(120, 100, 100)).toEqual({ r: 0, g: 255, b: 0 });
    });

    it('should convert blue (h=240, s=100, v=100) to RGB(0,0,255)', () => {
      expect(hsvToRgb(240, 100, 100)).toEqual({ r: 0, g: 0, b: 255 });
    });

    it('should convert white (h=0, s=0, v=100) to RGB(255,255,255)', () => {
      expect(hsvToRgb(0, 0, 100)).toEqual({ r: 255, g: 255, b: 255 });
    });

    it('should convert black (h=0, s=0, v=0) to RGB(0,0,0)', () => {
      expect(hsvToRgb(0, 0, 0)).toEqual({ r: 0, g: 0, b: 0 });
    });

    it('should convert h=60 sector (yellow)', () => {
      expect(hsvToRgb(60, 100, 100)).toEqual({ r: 255, g: 255, b: 0 });
    });

    it('should convert h=180 sector (cyan)', () => {
      expect(hsvToRgb(180, 100, 100)).toEqual({ r: 0, g: 255, b: 255 });
    });

    it('should convert h=300 sector (magenta)', () => {
      expect(hsvToRgb(300, 100, 100)).toEqual({ r: 255, g: 0, b: 255 });
    });

    it('should handle h=360 (same as h=0 — red)', () => {
      const result = hsvToRgb(360, 100, 100);
      expect(result.r).toBe(255);
      expect(result.b).toBe(0);
    });

    it('should handle the blue from the handoff (h=217, s=76, v=96)', () => {
      const { r, g, b } = hsvToRgb(217, 76, 96);
      // Converts back to approximately #3B82F6
      expect(r).toBeGreaterThan(50);
      expect(g).toBeGreaterThan(100);
      expect(b).toBeGreaterThan(200);
    });
  });

  // ─── rgbToHsv ────────────────────────────────────────────────────────────

  describe('rgbToHsv()', () => {
    it('should convert RGB(255,0,0) to H=0, S=100, V=100', () => {
      expect(rgbToHsv(255, 0, 0)).toEqual({ h: 0, s: 100, v: 100 });
    });

    it('should convert RGB(0,255,0) to H=120, S=100, V=100', () => {
      expect(rgbToHsv(0, 255, 0)).toEqual({ h: 120, s: 100, v: 100 });
    });

    it('should convert RGB(0,0,255) to H=240, S=100, V=100', () => {
      expect(rgbToHsv(0, 0, 255)).toEqual({ h: 240, s: 100, v: 100 });
    });

    it('should convert white RGB(255,255,255) to S=0, V=100', () => {
      const result = rgbToHsv(255, 255, 255);
      expect(result.s).toBe(0);
      expect(result.v).toBe(100);
    });

    it('should convert black RGB(0,0,0) to S=0, V=0', () => {
      const result = rgbToHsv(0, 0, 0);
      expect(result.s).toBe(0);
      expect(result.v).toBe(0);
    });
  });

  // ─── round-trip hsv ↔ rgb ────────────────────────────────────────────────

  describe('round-trip hsvToRgb → rgbToHsv', () => {
    it('should round-trip red (h=0, s=100, v=100)', () => {
      const rgb = hsvToRgb(0, 100, 100);
      const back = rgbToHsv(rgb.r, rgb.g, rgb.b);
      expect(back.s).toBe(100);
      expect(back.v).toBe(100);
    });

    it('should round-trip green (h=120, s=100, v=100)', () => {
      const rgb = hsvToRgb(120, 100, 100);
      const back = rgbToHsv(rgb.r, rgb.g, rgb.b);
      expect(back.h).toBe(120);
    });

    it('should round-trip an arbitrary color (h=200, s=60, v=80)', () => {
      const rgb = hsvToRgb(200, 60, 80);
      const back = rgbToHsv(rgb.r, rgb.g, rgb.b);
      // Allow ±1 rounding tolerance
      expect(Math.abs(back.h - 200)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.s - 60)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.v - 80)).toBeLessThanOrEqual(1);
    });
  });

  // ─── rgbToHex ────────────────────────────────────────────────────────────

  describe('rgbToHex()', () => {
    it('should convert RGB(255,0,0) to #FF0000', () => {
      expect(rgbToHex(255, 0, 0)).toBe('#FF0000');
    });

    it('should convert RGB(0,0,0) to #000000', () => {
      expect(rgbToHex(0, 0, 0)).toBe('#000000');
    });

    it('should convert RGB(255,255,255) to #FFFFFF', () => {
      expect(rgbToHex(255, 255, 255)).toBe('#FFFFFF');
    });

    it('should pad single-digit hex channels with leading zero', () => {
      expect(rgbToHex(0, 15, 255)).toBe('#000FFF');
    });

    it('should clamp values above 255', () => {
      expect(rgbToHex(300, 0, 0)).toBe('#FF0000');
    });

    it('should clamp values below 0', () => {
      expect(rgbToHex(-10, 0, 0)).toBe('#000000');
    });
  });

  // ─── hexToRgb ────────────────────────────────────────────────────────────

  describe('hexToRgb()', () => {
    it('should parse #FF0000 to RGB(255,0,0)', () => {
      expect(hexToRgb('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should parse lowercase #3b82f6', () => {
      const result = hexToRgb('#3b82f6');
      expect(result).not.toBeNull();
      expect(result!.r).toBe(0x3b);
      expect(result!.g).toBe(0x82);
      expect(result!.b).toBe(0xf6);
    });

    it('should parse hex without leading # by prepending it', () => {
      expect(hexToRgb('FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should return null for an invalid hex', () => {
      expect(hexToRgb('#ZZZZZZ')).toBeNull();
    });

    it('should return null for empty string', () => {
      expect(hexToRgb('')).toBeNull();
    });

    it('should return null for a 3-digit shorthand', () => {
      expect(hexToRgb('#FFF')).toBeNull();
    });
  });

  // ─── parseHex ────────────────────────────────────────────────────────────

  describe('parseHex()', () => {
    it('should return uppercase #RRGGBB for a valid lowercase #rrggbb', () => {
      expect(parseHex('#3b82f6')).toBe('#3B82F6');
    });

    it('should return uppercase #RRGGBB for an already-uppercase value', () => {
      expect(parseHex('#3B82F6')).toBe('#3B82F6');
    });

    it('should accept hex WITHOUT leading # (6 chars)', () => {
      expect(parseHex('3B82F6')).toBe('#3B82F6');
    });

    it('should return null for empty string', () => {
      expect(parseHex('')).toBeNull();
    });

    it('should return null for invalid chars', () => {
      expect(parseHex('#ZZZZZZ')).toBeNull();
    });

    it('should return null for 3-digit shorthand', () => {
      expect(parseHex('#FFF')).toBeNull();
    });

    it('should return null for 8-digit hex (RRGGBBAA)', () => {
      expect(parseHex('#3B82F6FF')).toBeNull();
    });

    it('should handle #000000 (black)', () => {
      expect(parseHex('#000000')).toBe('#000000');
    });

    it('should handle #FFFFFF (white)', () => {
      expect(parseHex('#FFFFFF')).toBe('#FFFFFF');
    });
  });

  // ─── parseAny ────────────────────────────────────────────────────────────

  describe('parseAny()', () => {
    it('should parse a valid hex string', () => {
      expect(parseAny('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should parse a hex without # prefix', () => {
      expect(parseAny('FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should parse a comma-separated rgb triplet "255, 0, 0"', () => {
      expect(parseAny('255, 0, 0')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should parse an rgb() function string "rgb(255, 0, 0)"', () => {
      expect(parseAny('rgb(255, 0, 0)')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should parse a space-separated triplet "100 150 200"', () => {
      const result = parseAny('100 150 200');
      expect(result).toEqual({ r: 100, g: 150, b: 200 });
    });

    it('should return null for a value with channel above 255', () => {
      expect(parseAny('256, 0, 0')).toBeNull();
    });

    it('should return null for an invalid string', () => {
      expect(parseAny('not-a-color')).toBeNull();
    });

    it('should return null for empty string', () => {
      expect(parseAny('')).toBeNull();
    });

    it('should return null for null input', () => {
      expect(parseAny(null)).toBeNull();
    });
  });

  // ─── round-trip hex ↔ rgb ────────────────────────────────────────────────

  describe('round-trip hexToRgb → rgbToHex', () => {
    it('should round-trip #3B82F6', () => {
      const rgb = hexToRgb('#3B82F6');
      expect(rgb).not.toBeNull();
      expect(rgbToHex(rgb!.r, rgb!.g, rgb!.b)).toBe('#3B82F6');
    });

    it('should round-trip #000000', () => {
      const rgb = hexToRgb('#000000');
      expect(rgb).not.toBeNull();
      expect(rgbToHex(rgb!.r, rgb!.g, rgb!.b)).toBe('#000000');
    });

    it('should round-trip #FFFFFF', () => {
      const rgb = hexToRgb('#FFFFFF');
      expect(rgb).not.toBeNull();
      expect(rgbToHex(rgb!.r, rgb!.g, rgb!.b)).toBe('#FFFFFF');
    });
  });
});
