import { BadRequestException } from '@nestjs/common';

import { reportingAssertValidColor } from './reporting-assert-valid-color.function.js';

/**
 * Unit tests for reportingAssertValidColor.
 *
 * BR-REPORT-CATEGORY-001: color MUST be a valid `#rrggbb` hex string (7 chars,
 * lowercase or uppercase). The shared function enforces this at handler level
 * because core-back's varchar type handler ignores `rules.pattern` — so the
 * FieldSchema `rules.pattern` entry is INERT at runtime and the check lives here.
 */
describe('reportingAssertValidColor', () => {
  // ────────────────────────────────────────────────────────────────────────
  // Valid inputs — must NOT throw
  // ────────────────────────────────────────────────────────────────────────
  const validColors = [
    '#f97316', // orange (common palette)
    '#6366f1', // indigo
    '#71717a', // zinc-500 (default System)
    '#000000', // black
    '#ffffff', // white
    '#ABCDEF', // uppercase
    '#aAbBcC', // mixed case
    '#123456', // exactly 7 chars
  ];

  test.each(validColors)('accepts valid hex color: %s', (color) => {
    expect(() => reportingAssertValidColor(color)).not.toThrow();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Invalid inputs — must throw BadRequestException
  // ────────────────────────────────────────────────────────────────────────
  const invalidColors = [
    'red', // named color
    '#GGG', // invalid hex chars
    '#12345678', // 9 chars — too long
    '#12345', // 6 chars — missing 1
    '##123456', // double hash
    '123456', // missing hash
    '#1234567', // 8 chars — one extra
    '', // empty string
    '#', // just a hash
    'rgb(0,0,0)', // RGB notation
  ];

  test.each(invalidColors)('rejects invalid color: %s', (color) => {
    expect(() => reportingAssertValidColor(color)).toThrow(BadRequestException);
  });
});
