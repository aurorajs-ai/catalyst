import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
  BusinessPartnerPortalOnPurchaseInvoiceExtracted,
  type BusinessPartnerPortalPurchaseInvoiceExtractedPayload,
} from './business-partner-portal-purchase-invoice-extracted.event.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService } from './business-partner-portal-purchase-invoice-extraction-completion.service.js';

const INVOICE_ID = '22222222-2222-4222-8222-222222222222';
const STATE_IDS: Record<string, string> = {
  EXTRACTED: 'state-extracted',
  IN_REVIEW: 'state-in-review',
};

const field = (name: string, value = 'v'): BusinessPartnerPortalInvoiceOcrExtraField => ({
  name,
  value,
  confidence: 0.8,
});

describe('BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService', () => {
  // A REAL emitter: the awaiting semantics under test are the emitter's, not a mock's.
  let eventEmitter: EventEmitter2;
  let sequence: string[];
  const reader = { findStateByCode: vi.fn() };
  const transitionHandler = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService;

  const complete = (
    overrides: Partial<{
      isDoubtful: boolean;
      extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
      configuredExtraFieldNames: string[];
    }> = {},
  ) =>
    service.main({
      invoiceId: INVOICE_ID,
      isDoubtful: false,
      extraFields: [],
      configuredExtraFieldNames: [],
      ...overrides,
    });

  const movedTo = (): string[] =>
    transitionHandler.main.mock.calls.map(
      ([payload]) =>
        Object.entries(STATE_IDS).find(([, id]) => id === payload.toStateId)?.[0] ?? '?',
    );

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    sequence = [];
    eventEmitter = new EventEmitter2();
    reader.findStateByCode.mockImplementation(async (_type: string, code: string) =>
      STATE_IDS[code] ? { id: STATE_IDS[code], code } : null,
    );
    transitionHandler.main.mockImplementation(async (payload: { toStateId: string }) => {
      sequence.push(`move:${movedTo().at(-1)}`);
      return payload;
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });

    service = new BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService(
      eventEmitter as never,
      reader as never,
      transitionHandler as never,
      createTraceService as never,
    );
  });

  describe('event payload', () => {
    it('carries the invoice id, the extra fields the OCR found and the configured names it did not find', async () => {
      const received: BusinessPartnerPortalPurchaseInvoiceExtractedPayload[] = [];
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, (payload) => {
        received.push(payload);
      });

      await complete({
        extraFields: [field('PO Number', 'PO-9')],
        configuredExtraFieldNames: ['PO Number', 'Delivery Note', 'Cost Center'],
      });

      expect(received).toEqual([
        {
          purchaseInvoiceHeaderId: INVOICE_ID,
          extraFields: [{ name: 'PO Number', value: 'PO-9', confidence: 0.8 }],
          missingExtraFieldNames: ['Delivery Note', 'Cost Center'],
        },
      ]);
    });

    it('reports every configured name as missing when the OCR found none', async () => {
      const received: BusinessPartnerPortalPurchaseInvoiceExtractedPayload[] = [];
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, (payload) => {
        received.push(payload);
      });

      await complete({ configuredExtraFieldNames: ['A', 'B'] });

      expect(received[0]).toMatchObject({ extraFields: [], missingExtraFieldNames: ['A', 'B'] });
    });
  });

  describe('order (the flow waits for every handler)', () => {
    it('moves to EXTRACTED only after a slow async handler has finished', async () => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        sequence.push('slow-handler-done');
      });
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        sequence.push('fast-handler-done');
      });

      await complete();

      expect(sequence).toEqual(['fast-handler-done', 'slow-handler-done', 'move:EXTRACTED']);
    });

    it('moves a clean invoice to EXTRACTED and stops there', async () => {
      await complete();

      expect(movedTo()).toEqual(['EXTRACTED']);
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('moves the invoice with the automatic mode and no account', async () => {
      await complete();

      const [payload, handlerMeta, options] = transitionHandler.main.mock.calls[0];
      expect(payload).toEqual({ id: INVOICE_ID, toStateId: STATE_IDS.EXTRACTED });
      expect(handlerMeta).toBeUndefined();
      expect(options).toEqual({ isAutomatic: true });
    });
  });

  describe('doubtful document', () => {
    it('goes EXTRACTED and then IN_REVIEW, after the handlers', async () => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        sequence.push('handler-done');
      });

      await complete({ isDoubtful: true });

      expect(sequence).toEqual(['handler-done', 'move:EXTRACTED', 'move:IN_REVIEW']);
      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  describe('a failing handler', () => {
    beforeEach(() => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        throw new Error('cost center lookup failed');
      });
    });

    it('does not make the flow throw, so the extraction job does not fail', async () => {
      await expect(complete()).resolves.toBeUndefined();
    });

    it('writes the error to the invoice trace, with no account, before the invoice moves on', async () => {
      await complete();

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      const [payload] = createTraceService.main.mock.calls[0];
      expect(payload).toMatchObject({
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
        accountId: null,
        detail: {
          eventName: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
          error: { name: 'Error', message: 'cost center lookup failed' },
        },
      });
      expect(sequence[0]).toBe('trace');
    });

    it('leaves the invoice in review (EXTRACTED, then IN_REVIEW) instead of losing it', async () => {
      await complete();

      expect(movedTo()).toEqual(['EXTRACTED', 'IN_REVIEW']);
    });

    it('moves a doubtful invoice to review once, not twice', async () => {
      await complete({ isDoubtful: true });

      expect(movedTo()).toEqual(['EXTRACTED', 'IN_REVIEW']);
    });
  });

  describe('every failing handler is accounted for', () => {
    it('waits for a slow handler even when another one fails first, and traces the failure', async () => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        throw new Error('fails fast');
      });
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        sequence.push('slow-handler-done');
      });

      await complete();

      expect(sequence).toEqual(['slow-handler-done', 'trace', 'move:EXTRACTED', 'move:IN_REVIEW']);
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
    });

    it('writes one trace entry per failing handler', async () => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        throw new Error('first failure');
      });
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        throw new Error('second failure');
      });

      await complete();

      const messages = createTraceService.main.mock.calls.map(
        ([payload]) => payload.detail.error.message,
      );
      expect(messages.sort()).toEqual(['first failure', 'second failure']);
      expect(movedTo()).toEqual(['EXTRACTED', 'IN_REVIEW']);
    });
  });

  describe('a Nest listener registered with the exported decorator', () => {
    @Injectable()
    class FailingExtension {
      @BusinessPartnerPortalOnPurchaseInvoiceExtracted()
      async complete(): Promise<void> {
        throw new Error('extension failed');
      }
    }

    it('makes the invoice go to review and writes the trace instead of failing silently', async () => {
      const moduleRef = await Test.createTestingModule({
        imports: [EventEmitterModule.forRoot()],
        providers: [FailingExtension],
      }).compile();
      await moduleRef.init();
      service = new BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService(
        moduleRef.get(EventEmitter2) as never,
        reader as never,
        transitionHandler as never,
        createTraceService as never,
      );

      await complete();

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main.mock.calls[0][0].detail.error.message).toBe(
        'extension failed',
      );
      expect(movedTo()).toEqual(['EXTRACTED', 'IN_REVIEW']);
      await moduleRef.close();
    });
  });

  it('fails visibly when a state of the machine is not configured, instead of leaving the invoice silently in RECEIVED', async () => {
    reader.findStateByCode.mockResolvedValue(null);

    await expect(complete()).rejects.toThrow('EXTRACTED');
    expect(transitionHandler.main).not.toHaveBeenCalled();
  });
});
