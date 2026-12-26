import {
  AuditingDataChangeWriterDisabledAdapter,
  type AuditingDataChangeWriterAdapter,
} from '@bridges/auditing/data-change/adapters/index.js';
import { Logger } from '@nestjs/common';
import { createAuditingWriter } from './auditing-data-change-writer.bridge.js';

describe('createAuditingWriter', () => {
  const enabledAdapter = { write: vi.fn() } as unknown as AuditingDataChangeWriterAdapter;
  const original = process.env.AUDITING_DATA_CHANGE_ENABLED;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    if (original === undefined) delete process.env.AUDITING_DATA_CHANGE_ENABLED;
    else process.env.AUDITING_DATA_CHANGE_ENABLED = original;
  });

  it.each([undefined, 'true'])('binds the real adapter when the variable is %s', (value) => {
    if (value === undefined) delete process.env.AUDITING_DATA_CHANGE_ENABLED;
    else process.env.AUDITING_DATA_CHANGE_ENABLED = value;

    expect(createAuditingWriter(enabledAdapter)).toBe(enabledAdapter);
    expect(warn).not.toHaveBeenCalled();
  });

  it('stays on the real adapter when only HTTP monitoring is switched off', () => {
    const originalHttp = process.env.AUDITING_HTTP_COMMUNICATION_ENABLED;
    delete process.env.AUDITING_DATA_CHANGE_ENABLED;
    process.env.AUDITING_HTTP_COMMUNICATION_ENABLED = 'false';
    try {
      expect(createAuditingWriter(enabledAdapter)).toBe(enabledAdapter);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      if (originalHttp === undefined) delete process.env.AUDITING_HTTP_COMMUNICATION_ENABLED;
      else process.env.AUDITING_HTTP_COMMUNICATION_ENABLED = originalHttp;
    }
  });

  it('binds the disabled adapter and logs exactly one warning when the variable is false', async () => {
    process.env.AUDITING_DATA_CHANGE_ENABLED = 'false';

    const writer = createAuditingWriter(enabledAdapter);

    expect(writer).toBeInstanceOf(AuditingDataChangeWriterDisabledAdapter);
    await writer.write([], { transaction: {} });
    expect(enabledAdapter.write).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('AUDITING_DATA_CHANGE_ENABLED=false');
  });

  it('fails the boot on an invalid value', () => {
    process.env.AUDITING_DATA_CHANGE_ENABLED = 'yes';

    expect(() => createAuditingWriter(enabledAdapter)).toThrow('AUDITING_DATA_CHANGE_ENABLED');
  });
});
