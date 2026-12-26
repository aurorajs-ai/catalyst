import {
  AuditingHttpMonitorDisabledAdapter,
  type AuditingHttpMonitorAdapter,
} from '@bridges/auditing/http-communication/adapters/index.js';
import { Logger } from '@nestjs/common';
import { createAuditingHttpMonitor } from './auditing-http-monitor.bridge.js';

describe('createAuditingHttpMonitor', () => {
  const enabledAdapter = { createFetch: vi.fn() } as unknown as AuditingHttpMonitorAdapter;
  const original = process.env.AUDITING_HTTP_COMMUNICATION_ENABLED;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    if (original === undefined) delete process.env.AUDITING_HTTP_COMMUNICATION_ENABLED;
    else process.env.AUDITING_HTTP_COMMUNICATION_ENABLED = original;
  });

  it.each([undefined, 'true'])('binds the recording adapter when the variable is %s', (value) => {
    if (value === undefined) delete process.env.AUDITING_HTTP_COMMUNICATION_ENABLED;
    else process.env.AUDITING_HTTP_COMMUNICATION_ENABLED = value;

    expect(createAuditingHttpMonitor(enabledAdapter)).toBe(enabledAdapter);
    expect(warn).not.toHaveBeenCalled();
  });

  it('stays on the recording adapter when only data-change auditing is switched off', () => {
    const originalDataChange = process.env.AUDITING_DATA_CHANGE_ENABLED;
    delete process.env.AUDITING_HTTP_COMMUNICATION_ENABLED;
    process.env.AUDITING_DATA_CHANGE_ENABLED = 'false';
    try {
      expect(createAuditingHttpMonitor(enabledAdapter)).toBe(enabledAdapter);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      if (originalDataChange === undefined) delete process.env.AUDITING_DATA_CHANGE_ENABLED;
      else process.env.AUDITING_DATA_CHANGE_ENABLED = originalDataChange;
    }
  });

  it('binds the disabled adapter and logs exactly one warning when the variable is false', () => {
    process.env.AUDITING_HTTP_COMMUNICATION_ENABLED = 'false';

    const monitor = createAuditingHttpMonitor(enabledAdapter);

    expect(monitor).toBeInstanceOf(AuditingHttpMonitorDisabledAdapter);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain('AUDITING_HTTP_COMMUNICATION_ENABLED=false');
  });

  it('fails the boot on an invalid value', () => {
    process.env.AUDITING_HTTP_COMMUNICATION_ENABLED = 'yes';

    expect(() => createAuditingHttpMonitor(enabledAdapter)).toThrow(
      'AUDITING_HTTP_COMMUNICATION_ENABLED',
    );
  });
});
