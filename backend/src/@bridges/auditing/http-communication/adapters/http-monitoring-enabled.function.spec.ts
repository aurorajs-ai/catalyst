import { parseHttpMonitoringEnabled } from './http-monitoring-enabled.function.js';

describe('parseHttpMonitoringEnabled', () => {
  it.each([
    [undefined, true],
    ['true', true],
    ['false', false],
  ])('maps %s to %s', (value, expected) => {
    expect(parseHttpMonitoringEnabled(value)).toBe(expected);
  });

  it.each(['yes', '', 'TRUE', '1'])('throws naming the variable and the value for %j', (value) => {
    expect(() => parseHttpMonitoringEnabled(value)).toThrow('HTTP_MONITORING_ENABLED');
    expect(() => parseHttpMonitoringEnabled(value)).toThrow(`got '${value}'`);
  });
});
