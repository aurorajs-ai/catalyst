import { readLoadConfig } from './load-config.js';

describe('readLoadConfig', () => {
  it('uses the agreed volume as defaults: 5000 invoices, a 500-document peak', () => {
    const config = readLoadConfig({});

    expect(config.invoiceCount).toBe(5000);
    expect(config.peakDocuments).toBe(500);
    expect(config.ocrLatencyMs).toBeGreaterThan(0);
    expect(config.stepTwoLatencyMs).toBeGreaterThan(0);
    expect(config.queueTimeoutMs).toBeGreaterThan(config.peakDocuments);
  });

  it('reads every knob from its environment variable', () => {
    const config = readLoadConfig({
      LOAD_INVOICE_COUNT: '60000',
      LOAD_PEAK_DOCUMENTS: '250',
      LOAD_OCR_LATENCY_MS: '0',
      LOAD_STEP_TWO_LATENCY_MS: '1500',
      LOAD_QUEUE_TIMEOUT_MS: '120000',
    });

    expect(config).toEqual({
      invoiceCount: 60000,
      peakDocuments: 250,
      ocrLatencyMs: 0,
      stepTwoLatencyMs: 1500,
      queueTimeoutMs: 120000,
    });
  });

  it('treats an empty value as unset', () => {
    expect(readLoadConfig({ LOAD_INVOICE_COUNT: '' }).invoiceCount).toBe(5000);
  });

  it.each(['abc', '-5', '1.5', '0'])('rejects %s as a count', (value) => {
    expect(() => readLoadConfig({ LOAD_INVOICE_COUNT: value })).toThrow(/LOAD_INVOICE_COUNT/);
  });

  it('rejects a negative latency but accepts zero', () => {
    expect(() => readLoadConfig({ LOAD_OCR_LATENCY_MS: '-1' })).toThrow(/LOAD_OCR_LATENCY_MS/);
    expect(readLoadConfig({ LOAD_OCR_LATENCY_MS: '0' }).ocrLatencyMs).toBe(0);
  });
});
