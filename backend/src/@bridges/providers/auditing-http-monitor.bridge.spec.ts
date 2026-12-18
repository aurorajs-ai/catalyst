import { AuditingHttpMonitorDisabledAdapter } from '@bridges/auditing/http-communication/adapters/auditing-http-monitor-disabled.adapter.js';
import type { AuditingHttpMonitorAdapter } from '@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.js';
import { Logger } from '@nestjs/common';
import { createAuditingHttpMonitor } from './auditing-http-monitor.bridge.js';

describe('createAuditingHttpMonitor', () => {
  const enabledAdapter = { createFetch: vi.fn() } as unknown as AuditingHttpMonitorAdapter;
  const original = process.env.HTTP_MONITORING_ENABLED;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    if (original === undefined) delete process.env.HTTP_MONITORING_ENABLED;
    else process.env.HTTP_MONITORING_ENABLED = original;
  });

  it.each([undefined, 'true'])('binds the recording adapter when the variable is %s', (value) => {
    if (value === undefined) delete process.env.HTTP_MONITORING_ENABLED;
    else process.env.HTTP_MONITORING_ENABLED = value;

    expect(createAuditingHttpMonitor(enabledAdapter)).toBe(enabledAdapter);
    expect(warn).not.toHaveBeenCalled();
  });

  it('binds the disabled adapter and logs exactly one warning when the variable is false', () => {
    process.env.HTTP_MONITORING_ENABLED = 'false';

    const monitor = createAuditingHttpMonitor(enabledAdapter);

    expect(monitor).toBeInstanceOf(AuditingHttpMonitorDisabledAdapter);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain('HTTP_MONITORING_ENABLED=false');
  });

  it('fails the boot on an invalid value', () => {
    process.env.HTTP_MONITORING_ENABLED = 'yes';

    expect(() => createAuditingHttpMonitor(enabledAdapter)).toThrow('HTTP_MONITORING_ENABLED');
  });
});
