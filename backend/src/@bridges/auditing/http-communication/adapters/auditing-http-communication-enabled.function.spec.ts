import { parseAuditingHttpCommunicationEnabled } from './auditing-http-communication-enabled.function.js';

describe('parseAuditingHttpCommunicationEnabled', () => {
  it.each([
    [undefined, true],
    ['true', true],
    ['false', false],
  ])('maps %s to %s', (value, expected) => {
    expect(parseAuditingHttpCommunicationEnabled(value)).toBe(expected);
  });

  it.each(['yes', '', 'TRUE', '1'])('throws naming the variable and the value for %j', (value) => {
    expect(() => parseAuditingHttpCommunicationEnabled(value)).toThrow(
      'AUDITING_HTTP_COMMUNICATION_ENABLED',
    );
    expect(() => parseAuditingHttpCommunicationEnabled(value)).toThrow(`got '${value}'`);
  });
});
