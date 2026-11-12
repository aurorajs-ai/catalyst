import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingProducerService } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from './business-partner-portal-transition-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const STORED_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const BLOCKED_STATE_ID = '66666666-6666-4666-8666-666666666666';
  const EXTRACTED_STATE_ID = '77777777-7777-4777-8777-777777777777';
  const EXTENDING_STATE_ID = '88888888-8888-4888-8888-888888888888';
  const TARGET_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const tx = { marker: 'HANDLER_TX' };
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };

  const storedInvoice = {
    id: INVOICE_ID,
    invoiceNumber: 'PINV-2026-0001',
    legalEntityId: 'le-1',
    supplierLegalName: 'ACME SL',
    supplierTin: 'B12345678',
    invoiceDate: '2026-09-01',
    totalAmount: 100,
    currencyCode: 'EUR',
    stateId: STORED_STATE_ID,
    issues: [] as string[],
  };

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const noticeService = { notify: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const repository = { findByIdForUpdate: vi.fn() };
  const stepTwoProducer = { enqueue: vi.fn() };
  const processingProducer = { enqueue: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  let handler: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler;

  const targetState = (code: string, categoryCode: string) => ({
    id: TARGET_STATE_ID,
    code,
    name: code,
    color: null,
    categoryCode,
    isInitial: false,
  });

  const move = (meta: object = { currentAccount: account }) =>
    handler.main({ id: INVOICE_ID, toStateId: TARGET_STATE_ID }, meta as never);

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(storedInvoice);
    transitioner.transition.mockResolvedValue(targetState('EXTRACTED', 'ENTRY'));
    noticeService.notify.mockResolvedValue(undefined);
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, _field: string, code: string) => ({
        id:
          {
            BLOCKED: BLOCKED_STATE_ID,
            EXTRACTED: EXTRACTED_STATE_ID,
            EXTENDING: EXTENDING_STATE_ID,
          }[code] ?? `state-of-${code}`,
        code,
      }),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler,
        // The real mover: only its ports are faked.
        BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
        // The real "entered state" decision: only the mail delivery behind it is faked.
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
        // The real state-entered service enqueues step 2 jobs through it; no step 2 state is entered here.
        {
          provide: BusinessPartnerPortalExtractionStepTwoProducerService,
          useValue: stepTwoProducer,
        },
        // Same for the send job: no READY_TO_SEND state is entered here.
        {
          provide: BusinessPartnerPortalPurchaseInvoiceSendProducerService,
          useValue: { enqueue: vi.fn() },
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
          useValue: processingProducer,
        },
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
          useValue: repository,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler);
  });

  it('passes the STORED state as from, the current account and the transaction to the port', async () => {
    await move();

    const [entityType, field, itemId, fromStateId, toStateId, isAutomatic, passedAccount, options] =
      transitioner.transition.mock.calls[0];
    expect(entityType).toBe('BusinessPartnerPortalPurchaseInvoiceHeader');
    expect(field).toBe('stateId');
    expect(itemId).toBe(INVOICE_ID);
    expect(fromStateId).toBe(STORED_STATE_ID);
    expect(toStateId).toBe(TARGET_STATE_ID);
    expect(isAutomatic).toBe(false);
    expect(passedAccount).toBe(account);
    expect(options.transaction).toBe(tx);
  });

  it('writes the new stateId, in the same transaction, only after the port accepts', async () => {
    await move();

    const [persisted, , meta] = updateByIdService.main.mock.calls[0];
    expect(persisted).toEqual({ id: INVOICE_ID, stateId: TARGET_STATE_ID });
    expect(meta.repositoryOptions.transaction).toBe(tx);
    expect(transitioner.transition.mock.invocationCallOrder[0]).toBeLessThan(
      updateByIdService.main.mock.invocationCallOrder[0],
    );
  });

  it('rejects a transition the machine does not configure: nothing is written, no notice goes out', async () => {
    // RECEIVED -> SENT has no edge: the real port rejects it (see the e2e); here the port
    // rejection must reach the caller untouched.
    transitioner.transition.mockRejectedValue(new Error('no transition configured'));

    await expect(move()).rejects.toThrow('no transition configured');

    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('requests an automatic transition only through the trailing in-process argument, with no account of its own', async () => {
    await handler.main({ id: INVOICE_ID, toStateId: TARGET_STATE_ID }, {}, { isAutomatic: true });

    const call = transitioner.transition.mock.calls[0];
    expect(call[5]).toBe(true);
    expect(call[6]).toBeNull();
  });

  it('ignores an isAutomatic smuggled into the payload: the role-checked manual mode runs', async () => {
    await handler.main(
      { id: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: true } as never,
      { currentAccount: account } as never,
    );

    const call = transitioner.transition.mock.calls[0];
    expect(call[5]).toBe(false);
    expect(call[6]).toBe(account);
  });

  describe('a manual entry into EXTRACTED', () => {
    const toExtracted = () =>
      handler.main({ id: INVOICE_ID, toStateId: EXTRACTED_STATE_ID }, {
        currentAccount: account,
      } as never);

    beforeEach(() => {
      transitioner.transition.mockResolvedValue({
        ...targetState('EXTRACTED', 'ENTRY'),
        id: EXTRACTED_STATE_ID,
      });
      repository.findByIdForUpdate.mockResolvedValue({
        id: INVOICE_ID,
        stateId: STORED_STATE_ID,
        issues: [
          'DOUBTFUL_DOCUMENT',
          'EXTRACTION_FAILED',
          'EXTENDING_FAILED',
          'TIMEOUT',
          'SEND_ERP_ERROR',
          'TAX_ERROR',
          'WITHOUT_SUPPLIER',
        ],
      });
    });

    it('clears the person-owned issues, TIMEOUT and SEND_ERP_ERROR and empties the discrepancies, in the transaction of the move', async () => {
      await toExtracted();

      const [persisted, , meta] = updateByIdService.main.mock.calls[0];
      expect(persisted).toEqual({
        id: INVOICE_ID,
        stateId: EXTRACTED_STATE_ID,
        stepTwoDiscrepancies: [],
        issues: ['TAX_ERROR', 'WITHOUT_SUPPLIER'],
      });
      expect(meta.repositoryOptions.transaction).toBe(tx);
    });

    it('never sets doubtAcceptedAt: only accept review closes the doubt, the generic move stays literal', async () => {
      await toExtracted();

      const [persisted] = updateByIdService.main.mock.calls[0];
      expect(persisted).not.toHaveProperty('doubtAcceptedAt');
    });

    it('runs no check itself: it only moves, and entering EXTRACTED enqueues the processing job', async () => {
      await toExtracted();

      expect(processingProducer.enqueue).toHaveBeenCalledWith(INVOICE_ID);
    });

    it('clears nothing in an AUTOMATIC move into EXTRACTED: the person-owned issues and the discrepancies stay', async () => {
      await handler.main(
        { id: INVOICE_ID, toStateId: EXTRACTED_STATE_ID },
        {},
        { isAutomatic: true },
      );

      expect(updateByIdService.main.mock.calls[0][0]).toEqual({
        id: INVOICE_ID,
        stateId: EXTRACTED_STATE_ID,
      });
    });

    it('clears nothing in a manual move into another state', async () => {
      transitioner.transition.mockResolvedValue(targetState('IN_REVIEW', 'REVIEW'));

      await move();

      expect(updateByIdService.main.mock.calls[0][0]).toEqual({
        id: INVOICE_ID,
        stateId: TARGET_STATE_ID,
      });
    });
  });

  describe('the repeat of step 2: a manual move into EXTENDING', () => {
    const toExtending = () =>
      handler.main({ id: INVOICE_ID, toStateId: EXTENDING_STATE_ID }, {
        currentAccount: account,
      } as never);

    beforeEach(() => {
      transitioner.transition.mockResolvedValue({
        ...targetState('EXTENDING', 'ENTRY'),
        id: EXTENDING_STATE_ID,
      });
    });

    it('is allowed while the invoice holds EXTENDING_FAILED and clears only that issue, in the transaction of the move', async () => {
      findByIdService.main.mockResolvedValue({
        ...storedInvoice,
        issues: ['EXTENDING_FAILED', 'WITHOUT_SUPPLIER'],
      });
      repository.findByIdForUpdate.mockResolvedValue({
        id: INVOICE_ID,
        stateId: STORED_STATE_ID,
        issues: ['EXTENDING_FAILED', 'WITHOUT_SUPPLIER'],
      });

      await toExtending();

      expect(updateByIdService.main.mock.calls[0][0]).toEqual({
        id: INVOICE_ID,
        stateId: EXTENDING_STATE_ID,
        issues: ['WITHOUT_SUPPLIER'],
      });
    });

    it('enqueues the step 2 job on entering EXTENDING', async () => {
      findByIdService.main.mockResolvedValue({ ...storedInvoice, issues: ['EXTENDING_FAILED'] });
      repository.findByIdForUpdate.mockResolvedValue({
        id: INVOICE_ID,
        stateId: STORED_STATE_ID,
        issues: ['EXTENDING_FAILED'],
      });

      await toExtending();

      expect(stepTwoProducer.enqueue).toHaveBeenCalledWith(INVOICE_ID);
    });

    it.each([[[]], [['TAX_ERROR', 'DUPLICATED']]])(
      'answers 409 before writing anything when the invoice holds no EXTENDING_FAILED (issues %j)',
      async (issues) => {
        findByIdService.main.mockResolvedValue({ ...storedInvoice, issues });

        const rejection = await toExtending().catch((error: unknown) => error);

        expect(rejection).toBeInstanceOf(ConflictException);
        expect((rejection as ConflictException).getResponse()).toMatchObject({
          statusCode: 409,
          translation: 'business-partner-portal.error.purchaseInvoiceStepTwoRepeatNeedsFailure',
        });
        expect(transitioner.transition).not.toHaveBeenCalled();
        expect(updateByIdService.main).not.toHaveBeenCalled();
        expect(stepTwoProducer.enqueue).not.toHaveBeenCalled();
      },
    );

    it('refuses it for an invoice in ERROR too: ERROR to EXTENDING is reachable only through the reprocess operation', async () => {
      findByIdService.main.mockResolvedValue({
        ...storedInvoice,
        stateId: 'state-error',
        issues: ['TIMEOUT'],
      });

      await expect(toExtending()).rejects.toBeInstanceOf(ConflictException);

      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('leaves an automatic move to the state machine: the guard reads no issue', async () => {
      await handler.main(
        { id: INVOICE_ID, toStateId: EXTENDING_STATE_ID },
        {},
        { isAutomatic: true },
      );

      expect(transitioner.transition).toHaveBeenCalledTimes(1);
    });
  });

  describe('an invoice holding DUPLICATED', () => {
    it('accepts a generic manual move: there is no 409 and the duplicate check runs again in PROCESSING', async () => {
      findByIdService.main.mockResolvedValue({ ...storedInvoice, issues: ['DUPLICATED'] });

      await expect(move()).resolves.toBeDefined();

      expect(transitioner.transition).toHaveBeenCalledTimes(1);
    });
  });

  describe('an invoice in BLOCKED', () => {
    beforeEach(() => {
      findByIdService.main.mockResolvedValue({ ...storedInvoice, stateId: BLOCKED_STATE_ID });
    });

    it('rejects a manual move with a 409 that points to release-hold: nothing is moved, no notice goes out', async () => {
      const rejection = await move().catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ConflictException);
      expect((rejection as ConflictException).getResponse()).toMatchObject({
        statusCode: 409,
        translation: 'business-partner-portal.error.purchaseInvoiceHeldNeedsRelease',
      });
      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('leaves an automatic move to the state machine', async () => {
      await handler.main({ id: INVOICE_ID, toStateId: TARGET_STATE_ID }, {}, { isAutomatic: true });

      expect(transitioner.transition).toHaveBeenCalledTimes(1);
    });
  });

  it('throws NotFoundException when the invoice does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(move()).rejects.toThrow(NotFoundException);
    expect(transitioner.transition).not.toHaveBeenCalled();
  });

  describe('notice on entering a review state', () => {
    it('emits INVOICE_IN_REVIEW when the target is IN_REVIEW', async () => {
      transitioner.transition.mockResolvedValue(targetState('IN_REVIEW', 'REVIEW'));

      await move();

      expect(noticeService.notify).toHaveBeenCalledWith(
        expect.objectContaining({ legalEntityId: 'le-1', noticeType: 'INVOICE_IN_REVIEW' }),
      );
    });

    it('emits only after the transaction that wrote the state has committed', async () => {
      transitioner.transition.mockResolvedValue(targetState('IN_REVIEW', 'REVIEW'));
      let committed = false;
      db.transaction.mockImplementationOnce(async (callback) => {
        const result = await callback(tx);
        committed = true;
        return result;
      });
      noticeService.notify.mockImplementation(async () => {
        expect(committed).toBe(true);
      });

      await move();

      expect(noticeService.notify).toHaveBeenCalledTimes(1);
    });

    it('does not emit when the target is not a review state', async () => {
      transitioner.transition.mockResolvedValue(targetState('BLOCKED', 'WAITING'));

      await move();

      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('does not emit when the invoice has no legal entity', async () => {
      findByIdService.main.mockResolvedValue({ ...storedInvoice, legalEntityId: null });
      transitioner.transition.mockResolvedValue(targetState('IN_REVIEW', 'REVIEW'));

      await move();

      expect(noticeService.notify).not.toHaveBeenCalled();
    });
  });
});
