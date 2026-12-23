import type {
  BusinessPartnerPortalInvoiceOcrHeader,
  BusinessPartnerPortalInvoiceOcrInput,
  BusinessPartnerPortalInvoiceOcrResult,
} from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

const TAX_RATE = 21;
const LINE_AMOUNTS_CENTS = [12_500, 4_990, 31_000];

const toEuros = (cents: number): number => cents / 100;

/**
 * Load-test stand-in for the agent OCR adapter: answers a valid, plausible invoice after a fixed
 * latency, with no network. Every call carries its own supplier invoice number so the portal's
 * duplicate check never flags a load document.
 */
export class SimulatedInvoiceOcrService extends BusinessPartnerPortalInvoiceOcrService {
  private callCount = 0;

  constructor(private readonly latencyMs: number) {
    super();
  }

  async analyze(
    _input: BusinessPartnerPortalInvoiceOcrInput,
  ): Promise<BusinessPartnerPortalInvoiceOcrResult> {
    const sequence = ++this.callCount;

    if (this.latencyMs > 0) {
      await sleep(this.latencyMs);
    }

    const subtotalCents = LINE_AMOUNTS_CENTS.reduce((sum, cents) => sum + cents, 0);
    const taxCents = Math.round((subtotalCents * TAX_RATE) / 100);
    const subtotal = toEuros(subtotalCents);
    const totalTax = toEuros(taxCents);

    const header: BusinessPartnerPortalInvoiceOcrHeader = {
      supplierTaxId: `ESB${String(10_000_000 + (sequence % 50)).padStart(8, '0')}`,
      supplierName: `Load Supplier ${sequence % 50}`,
      supplierAddress: {
        addressLine1: 'Calle de la Prueba 1',
        addressLine2: null,
        city: 'Madrid',
        postalCode: '28001',
        province: 'Madrid',
        country: 'ES',
      },
      customerTaxId: null,
      invoiceNumber: `LOAD-${Date.now()}-${sequence}`,
      invoiceDate: '2026-09-15',
      dueDate: '2026-10-15',
      paymentTerms: '30 days',
      currencyCode: 'EUR',
      subtotal,
      totalTax,
      total: toEuros(subtotalCents + taxCents),
    };

    return {
      classification: { isInvoice: true, needsReview: false, reviewReason: null },
      header,
      lines: LINE_AMOUNTS_CENTS.map((cents, index) => ({
        description: `Simulated line ${index + 1}`,
        quantity: 1,
        unitPrice: toEuros(cents),
        amount: toEuros(cents),
        taxRate: TAX_RATE,
      })),
      taxes: [
        {
          kind: 'TAX',
          rate: TAX_RATE,
          taxableAmount: subtotal,
          taxAmount: totalTax,
        },
      ],
      extraFields: [],
      reading: {
        agent: 'invoice-step-one',
        version: '1.0',
        runId: randomUUID(),
        model: 'simulated',
      },
      rawResponse: { simulated: true, sequence },
    };
  }
}
