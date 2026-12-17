import { parseAuditingEnabled } from './auditing-enabled.function.js';

describe('parseAuditingEnabled', () => {
  it.each([
    [undefined, true],
    ['true', true],
    ['false', false],
  ])('maps %s to %s', (value, expected) => {
    expect(parseAuditingEnabled(value)).toBe(expected);
  });

  it.each(['yes', '', 'TRUE', '1'])('throws naming the variable and the value for %j', (value) => {
    expect(() => parseAuditingEnabled(value)).toThrow(
      `AUDITING_ENABLED must be 'true' or 'false', got '${value}'`,
    );
  });
});
