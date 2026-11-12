import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { SimulatedInvoiceOcrService } from './simulated-invoice-ocr.service.js';

const input = {
  content: Buffer.from('fake'),
  mediaType: 'application/pdf',
  extraFieldNames: [] as string[],
};

describe('SimulatedInvoiceOcrService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is an implementation of the OCR port', () => {
    expect(new SimulatedInvoiceOcrService(0)).toBeInstanceOf(
      BusinessPartnerPortalInvoiceOcrService,
    );
  });

  it('answers only after the configured latency', async () => {
    vi.useFakeTimers();
    const settled = vi.fn();

    const pending = new SimulatedInvoiceOcrService(2000).analyze(input).then(settled);

    await vi.advanceTimersByTimeAsync(1999);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(settled).toHaveBeenCalledTimes(1);
  });

  it('answers an invoice the model does not doubt, so the doubt check classifies it INVOICE', async () => {
    const result = await new SimulatedInvoiceOcrService(0).analyze(input);

    expect(result.classification).toEqual({
      isInvoice: true,
      needsReview: false,
      reviewReason: null,
    });
  });

  it('answers a coherent document: lines add up to the subtotal and subtotal plus tax to the total', async () => {
    const { header, lines, taxes } = await new SimulatedInvoiceOcrService(0).analyze(input);

    const linesTotal = lines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
    expect(lines.length).toBeGreaterThan(0);
    expect(linesTotal).toBeCloseTo(header.subtotal ?? NaN, 2);
    expect((header.subtotal ?? NaN) + (header.totalTax ?? NaN)).toBeCloseTo(header.total ?? NaN, 2);
    expect(taxes).toHaveLength(1);
    expect(taxes[0].taxableAmount).toBeCloseTo(header.subtotal ?? NaN, 2);
    expect(taxes[0].taxAmount).toBeCloseTo(header.totalTax ?? NaN, 2);
    expect(header.currencyCode).toBe('EUR');
    expect(header.invoiceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('gives every call its own supplier invoice number, so nothing is flagged as a duplicate', async () => {
    const ocr = new SimulatedInvoiceOcrService(0);

    const numbers = await Promise.all(
      Array.from({ length: 50 }, async () => (await ocr.analyze(input)).header.invoiceNumber),
    );

    expect(new Set(numbers).size).toBe(50);
  });

  it('carries no confidence and no tables: the result has the shape of the model reading', async () => {
    const result = await new SimulatedInvoiceOcrService(0).analyze(input);

    expect(JSON.stringify(result)).not.toContain('confidence');
    expect(result).not.toHaveProperty('tables');
    expect(result).not.toHaveProperty('rawResponse');
  });

  it('marks its reader and its reading as simulated', async () => {
    const result = await new SimulatedInvoiceOcrService(0).analyze(input);

    expect(result.reader).toEqual({ model: 'simulated', promptVersion: 'simulated' });
    expect(result.reading).toMatchObject({ simulated: true });
  });
});
