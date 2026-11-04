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
const field = (name: string, value = 'v'): BusinessPartnerPortalInvoiceOcrExtraField => ({
  name,
  value,
  confidence: 0.8,
});

describe('BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService', () => {
  // A REAL emitter: the awaiting semantics under test are the emitter's, not a mock's.
  let eventEmitter: EventEmitter2;
  let sequence: string[];
  const stateMover = { moveTo: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const routingService = { main: vi.fn() };
  const definitionReader = { listActiveDefinitions: vi.fn() };
  const valueStore = { saveByKey: vi.fn() };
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

  const movedTo = (): string[] => stateMover.moveTo.mock.calls.map(([, stateCode]) => stateCode);
  const writtenIssues = (): string[] | undefined =>
    stateMover.moveTo.mock.calls[0]?.[4]?.invoiceChanges?.issues;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    sequence = [];
    eventEmitter = new EventEmitter2();
    stateMover.moveTo.mockImplementation(async (_invoiceId: string, stateCode: string) => {
      sequence.push(`move:${stateCode}`);
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });
    routingService.main.mockImplementation(async () => {
      sequence.push('route');
    });
    definitionReader.listActiveDefinitions.mockResolvedValue([]);
    valueStore.saveByKey.mockImplementation(async () => {
      sequence.push('save');
    });

    service = new BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService(
      eventEmitter as never,
      stateMover as never,
      createTraceService as never,
      routingService as never,
      definitionReader as never,
      valueStore as never,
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

  describe('custom field values of the header', () => {
    const HEADER = 'BusinessPartnerPortalPurchaseInvoiceHeader';
    const definitions = (...keys: string[]) => keys.map((key) => ({ id: `id-${key}`, key }));

    it('saves the extracted values whose name is the key of an active header definition, by key, on the header entity type', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue(definitions('PO Number', 'Locator'));

      await complete({
        extraFields: [field('PO Number', 'PO-9'), field('Unrelated', 'x'), field('Locator', 'L-1')],
      });

      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledWith(HEADER);
      expect(valueStore.saveByKey).toHaveBeenCalledTimes(1);
      expect(valueStore.saveByKey).toHaveBeenCalledWith(HEADER, INVOICE_ID, {
        'PO Number': 'PO-9',
        Locator: 'L-1',
      });
    });

    it('writes nothing when no extracted name is a header definition key (a position-only key is left to the extension)', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue(definitions('PO Number'));

      await complete({ extraFields: [field('Line Locator', 'L-1')] });

      expect(valueStore.saveByKey).not.toHaveBeenCalled();
    });

    it('writes nothing when the client has no header definition', async () => {
      await complete({ extraFields: [field('PO Number', 'PO-9')] });

      expect(valueStore.saveByKey).not.toHaveBeenCalled();
    });

    it('skips a blank value: a NUMBER definition would otherwise store 0 for an empty text', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue(definitions('A', 'B'));

      await complete({ extraFields: [field('A', '  '), field('B', 'b')] });

      expect(valueStore.saveByKey).toHaveBeenCalledWith(HEADER, INVOICE_ID, { B: 'b' });
    });

    it('keeps the first value when the OCR returns the same name twice', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue(definitions('A'));

      await complete({ extraFields: [field('A', 'first'), field('A', 'second')] });

      expect(valueStore.saveByKey).toHaveBeenCalledWith(HEADER, INVOICE_ID, { A: 'first' });
    });

    it('saves before the listeners run and before the routing (identification, step 2 decision and move)', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue(definitions('A'));
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        sequence.push('listener');
      });

      await complete({ extraFields: [field('A', 'a')] });

      expect(sequence).toEqual(['save', 'listener', 'route']);
    });

    describe('when the store rejects a value', () => {
      beforeEach(() => {
        definitionReader.listActiveDefinitions.mockResolvedValue(definitions('A'));
        valueStore.saveByKey.mockRejectedValue(new Error('Custom field "A" expects a number'));
      });

      it('does not make the flow throw, still runs the listeners and sends the invoice to review without identification', async () => {
        eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
          sequence.push('listener');
        });

        await expect(complete({ extraFields: [field('A', 'abc')] })).resolves.toBeUndefined();

        expect(sequence).toEqual(['listener', 'trace', 'move:IN_REVIEW']);
        expect(writtenIssues()).toEqual(['EXTRACTION_FAILED']);
        expect(routingService.main).not.toHaveBeenCalled();
      });

      it('writes the rejection to the invoice trace as an extraction handler error naming the step', async () => {
        await complete({ extraFields: [field('A', 'abc')] });

        expect(createTraceService.main).toHaveBeenCalledTimes(1);
        expect(createTraceService.main.mock.calls[0][0]).toMatchObject({
          purchaseInvoiceHeaderId: INVOICE_ID,
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
          accountId: null,
          detail: {
            step: 'CUSTOM_FIELD_VALUES',
            error: { name: 'Error', message: 'Custom field "A" expects a number' },
          },
        });
      });
    });

    it('also sends the invoice to review when the definitions cannot be read', async () => {
      definitionReader.listActiveDefinitions.mockRejectedValue(new Error('db down'));

      await complete({ extraFields: [field('A', 'a')] });

      expect(movedTo()).toEqual(['IN_REVIEW']);
      expect(writtenIssues()).toEqual(['EXTRACTION_FAILED']);
      expect(routingService.main).not.toHaveBeenCalled();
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

      expect(sequence).toEqual(['fast-handler-done', 'slow-handler-done', 'route']);
    });

    it('routes a clean invoice from RECEIVED and writes no trace', async () => {
      await complete();

      expect(routingService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('never writes the EXTRACTION_STEP_TWO_REQUESTED trace: the decision travels nowhere', async () => {
      await complete();

      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  describe('routing', () => {
    it('hands the invoice to the shared routine with the RECEIVED state and the IDENTIFICATION origin: it identifies, decides step 2 and moves there', async () => {
      await complete();

      expect(routingService.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        fromStateCode: 'RECEIVED',
        origin: 'IDENTIFICATION',
        isDoubtful: false,
      });
    });

    it('routes a doubtful document too, telling the routine it is doubtful: the supplier decides where it goes', async () => {
      await complete({ isDoubtful: true });

      expect(routingService.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        fromStateCode: 'RECEIVED',
        origin: 'IDENTIFICATION',
        isDoubtful: true,
      });
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('does not route when a listener failed', async () => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        throw new Error('listener failed');
      });

      await complete();

      expect(routingService.main).not.toHaveBeenCalled();
    });
  });

  describe('doubtful document', () => {
    it('is routed after the handlers, not moved to review by this service', async () => {
      eventEmitter.on(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        sequence.push('handler-done');
      });

      await complete({ isDoubtful: true });

      expect(sequence).toEqual(['handler-done', 'route']);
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

    it('leaves the invoice in review holding EXTRACTION_FAILED instead of losing it', async () => {
      await complete();

      expect(movedTo()).toEqual(['IN_REVIEW']);
      expect(writtenIssues()).toEqual(['EXTRACTION_FAILED']);
    });

    it('moves a doubtful invoice with a failing handler to review once, holding both issues', async () => {
      await complete({ isDoubtful: true });

      expect(movedTo()).toEqual(['IN_REVIEW']);
      expect(writtenIssues()).toEqual(['DOUBTFUL_DOCUMENT', 'EXTRACTION_FAILED']);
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

      expect(sequence).toEqual(['slow-handler-done', 'trace', 'move:IN_REVIEW']);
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
      expect(movedTo()).toEqual(['IN_REVIEW']);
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
        stateMover as never,
        createTraceService as never,
        routingService as never,
        definitionReader as never,
        valueStore as never,
      );

      await complete();

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main.mock.calls[0][0].detail.error.message).toBe(
        'extension failed',
      );
      expect(movedTo()).toEqual(['IN_REVIEW']);
      await moduleRef.close();
    });
  });

  it('fails visibly when the mover cannot move the invoice, instead of leaving the invoice silently in RECEIVED', async () => {
    routingService.main.mockRejectedValue(new Error('State "EXTRACTED" is not configured'));

    await expect(complete()).rejects.toThrow('EXTRACTED');
  });
});
