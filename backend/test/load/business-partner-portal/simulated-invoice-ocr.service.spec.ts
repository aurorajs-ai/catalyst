import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { SimulatedInvoiceOcrService } from './simulated-invoice-ocr.service.js';

const input = {
  content: Buffer.from('fake'),
  mediaType: 'application/pdf',
  documentReference: 'document-1',
  extraFieldNames: [] as string[],
  legalEntityTin: null,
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

  it('answers an INVOICE classification that asks for no review, so the document becomes a plain invoice', async () => {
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

  it('marks its raw response as simulated', async () => {
    const result = await new SimulatedInvoiceOcrService(0).analyze(input);

    expect(result.rawResponse).toMatchObject({ simulated: true });
  });
});
