import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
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
  const DUPLICATE_STATE_ID = '55555555-5555-4555-8555-555555555555';
  const HELD_STATE_ID = '66666666-6666-4666-8666-666666666666';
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
  };

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const noticeService = { notify: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const identificationService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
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
    identificationService.main.mockResolvedValue({ isDeleted: false });
    transitioner.transition.mockResolvedValue(targetState('EXTRACTED', 'ENTRY'));
    noticeService.notify.mockResolvedValue(undefined);
    stateReader.findStateByCode.mockImplementation(async (_entityType: string, code: string) =>
      code === 'HELD' ? { id: HELD_STATE_ID, code } : { id: DUPLICATE_STATE_ID, code },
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
          useValue: { enqueue: vi.fn() },
        },
        // Same for the send job: no READY_TO_SEND state is entered here.
        {
          provide: BusinessPartnerPortalPurchaseInvoiceSendProducerService,
          useValue: { enqueue: vi.fn() },
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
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
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler);
  });

  it('passes the STORED state as from, the current account and the transaction to the port', async () => {
    await move();

    const [entityType, itemId, fromStateId, toStateId, isAutomatic, passedAccount, options] =
      transitioner.transition.mock.calls[0];
    expect(entityType).toBe('BusinessPartnerPortalPurchaseInvoiceHeader');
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
    // RECEIVED -> SENT_TO_SAP has no edge: the real port rejects it (see the e2e); here the port
    // rejection must reach the caller untouched.
    transitioner.transition.mockRejectedValue(new Error('no transition configured'));

    await expect(move()).rejects.toThrow('no transition configured');

    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('requests an automatic transition only through the trailing in-process argument, with no account of its own', async () => {
    await handler.main({ id: INVOICE_ID, toStateId: TARGET_STATE_ID }, {}, { isAutomatic: true });

    const call = transitioner.transition.mock.calls[0];
    expect(call[4]).toBe(true);
    expect(call[5]).toBeNull();
  });

  it('ignores an isAutomatic smuggled into the payload: the role-checked manual mode runs', async () => {
    await handler.main(
      { id: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: true } as never,
      { currentAccount: account } as never,
    );

    const call = transitioner.transition.mock.calls[0];
    expect(call[4]).toBe(false);
    expect(call[5]).toBe(account);
  });

  describe('identification on a manual entry into EXTRACTED', () => {
    const VERDICT_STATE_ID = '44444444-4444-4444-8444-444444444444';

    beforeEach(() => {
      transitioner.transition.mockResolvedValue(targetState('EXTRACTED', 'ENTRY'));
    });

    it('re-runs the programmatic steps after the move and returns the invoice the verdict left', async () => {
      let identified = false;
      identificationService.main.mockImplementation(async () => {
        identified = true;
        return { isDeleted: false };
      });
      findByIdService.main.mockImplementation(async () => ({
        ...storedInvoice,
        stateId: identified ? VERDICT_STATE_ID : STORED_STATE_ID,
      }));

      const result = await move();

      // The account of the reviewer travels, so the rules trace names who triggered the evaluation.
      expect(identificationService.main).toHaveBeenCalledWith(
        INVOICE_ID,
        'RE_IDENTIFICATION',
        account,
      );
      expect(updateByIdService.main.mock.invocationCallOrder[0]).toBeLessThan(
        identificationService.main.mock.invocationCallOrder[0],
      );
      expect(result.stateId).toBe(VERDICT_STATE_ID);
    });

    it('returns the invoice as moved, without re-reading it, when a rule deleted it during the identification', async () => {
      let identified = false;
      identificationService.main.mockImplementation(async () => {
        identified = true;
        return { isDeleted: true };
      });
      findByIdService.main.mockImplementation(async () => {
        if (identified) throw new NotFoundException('deleted by a rule');
        return storedInvoice;
      });

      await expect(move()).resolves.toEqual(storedInvoice);
    });

    it('does not run for an automatic transition into EXTRACTED', async () => {
      await handler.main({ id: INVOICE_ID, toStateId: TARGET_STATE_ID }, {}, { isAutomatic: true });

      expect(identificationService.main).not.toHaveBeenCalled();
    });

    it('does not run for a manual transition into another state', async () => {
      transitioner.transition.mockResolvedValue(targetState('IN_REVIEW', 'REVIEW'));

      await move();

      expect(identificationService.main).not.toHaveBeenCalled();
    });

    it('does not run when the port rejects the transition', async () => {
      transitioner.transition.mockRejectedValue(new Error('no transition configured'));

      await expect(move()).rejects.toThrow('no transition configured');

      expect(identificationService.main).not.toHaveBeenCalled();
    });
  });

  describe('an invoice in DUPLICATE', () => {
    beforeEach(() => {
      findByIdService.main.mockResolvedValue({ ...storedInvoice, stateId: DUPLICATE_STATE_ID });
    });

    it('rejects a manual move with a 409 that points to force-duplicate: nothing is moved, no identification runs', async () => {
      const rejection = await move().catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ConflictException);
      expect((rejection as ConflictException).getResponse()).toMatchObject({
        statusCode: 409,
        translation: 'business-partner-portal.error.purchaseInvoiceDuplicateNeedsForce',
      });
      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(identificationService.main).not.toHaveBeenCalled();
      expect(stateReader.findStateByCode).toHaveBeenCalledWith(
        'BusinessPartnerPortalPurchaseInvoiceHeader',
        'DUPLICATE',
      );
    });

    it('leaves an automatic move to the state machine, which has no edge out of DUPLICATE for it', async () => {
      await handler.main({ id: INVOICE_ID, toStateId: TARGET_STATE_ID }, {}, { isAutomatic: true });

      expect(transitioner.transition).toHaveBeenCalledTimes(1);
    });
  });

  describe('an invoice in HELD', () => {
    beforeEach(() => {
      findByIdService.main.mockResolvedValue({ ...storedInvoice, stateId: HELD_STATE_ID });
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

    it.each(['DUPLICATE', 'BLOCKED_WITHOUT_SUPPLIER'])(
      'does not emit INVOICE_IN_REVIEW for %s (its own notice is emitted elsewhere)',
      async (code) => {
        transitioner.transition.mockResolvedValue(targetState(code, 'REVIEW'));

        await move();

        expect(noticeService.notify).not.toHaveBeenCalled();
      },
    );

    it('does not emit when the target is not a review state', async () => {
      transitioner.transition.mockResolvedValue(targetState('READY_TO_SEND', 'READY_TO_SEND'));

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
