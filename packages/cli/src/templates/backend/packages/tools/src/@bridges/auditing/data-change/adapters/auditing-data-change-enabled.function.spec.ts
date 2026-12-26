import { parseAuditingDataChangeEnabled } from './auditing-data-change-enabled.function.js';

describe('parseAuditingDataChangeEnabled', () => {
  it.each([
    [undefined, true],
    ['true', true],
    ['false', false],
  ])('maps %s to %s', (value, expected) => {
    expect(parseAuditingDataChangeEnabled(value)).toBe(expected);
  });

  it.each(['yes', '', 'TRUE', '1'])('throws naming the variable and the value for %j', (value) => {
    expect(() => parseAuditingDataChangeEnabled(value)).toThrow(
      `AUDITING_DATA_CHANGE_ENABLED must be 'true' or 'false', got '${value}'`,
    );
  });
});
