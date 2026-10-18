// A purchase invoice header may only reference an OUTGOING payment method. On update the
// guard runs only when the payload carries paymentMethodId. These specs use the REAL guard
// service (only the payment-method lookup is faked), so removing the guard call from the
// handler makes them fail.
import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';

import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler } from './business-partner-portal-update-purchase-invoice-header-by-id.handler.js';

describe('BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method', () => {
  let handler: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler;

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const findPaymentMethodByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter
  const findPartnerService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const identificationService = { main: vi.fn() };
  const rulesEvaluationService = { identifySupplier: vi.fn(), main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const tx = { marker: 'UPDATE_TX' };
  const db = { transaction: vi.fn() };
  let sequence: string[];

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  // What the update service receives: the save always runs in one transaction.
  const txMeta = {
    ...handlerMeta,
    repositoryOptions: { ...handlerMeta.repositoryOptions, transaction: tx },
  };
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const paymentMethodId = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';
  const persisted = { id, invoiceNumber: 'PINV-2026-0001', paymentMethodId: null, notes: null };

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    findByIdService.main.mockResolvedValue(persisted);
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });
    updateByIdService.main.mockImplementation(async () => {
      sequence.push('update');
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });
    stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
      sequence.push(`move:${code}`);
    });
    identificationService.main.mockImplementation(async () => {
      sequence.push('identify');
      return { isDeleted: false };
    });
    customFieldValueService.save.mockImplementation(async () => {
      sequence.push('save');
    });
    rulesEvaluationService.identifySupplier.mockImplementation(async () => {
      sequence.push('identification rules');
      return { isSupplierAssociated: false, result: { rules: [] } };
    });
    rulesEvaluationService.main.mockImplementation(async () => {
      sequence.push('rules');
      return { isDeleted: false, result: { rules: [] } };
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        // The real edition: the handler delegates the lock, the copy and the post-commit steps to it.
        BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
        // The real copy: the values asserted below are what it computes from the masters.
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService,
          useValue: customFieldValueService,
        },
        {
          provide: BusinessPartnerPortalFindBusinessPartnerByIdService,
          useValue: findPartnerService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
          useValue: rulesEvaluationService,
        },
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalFindPaymentMethodByIdService,
          useValue: findPaymentMethodByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler);
  });

  it('updates when the payment method is OUTGOING', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
    });

    await handler.main({ id, paymentMethodId } as any, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id, paymentMethodId }),
      undefined,
      txMeta,
    );
  });

  it('rejects an INCOMING payment method with 400 — update service NOT called', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
    });

    await expect(
      handler.main({ id, paymentMethodId } as any, undefined, handlerMeta as any),
    ).rejects.toThrow(BadRequestException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects an unknown payment method id — update service NOT called', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id, paymentMethodId } as any, undefined, handlerMeta as any),
    ).rejects.toThrow(NotFoundException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('accepts an explicit null paymentMethodId without querying the catalog', async () => {
    await handler.main({ id, paymentMethodId: null } as any, undefined, handlerMeta as any);

    expect(findPaymentMethodByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalled();
  });

  it('does not query the payment method when the payload carries no paymentMethodId', async () => {
    await handler.main({ id, notes: 'checked' } as any, undefined, handlerMeta as any);

    expect(findPaymentMethodByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id, notes: 'checked' }),
      undefined,
      txMeta,
    );
  });

  describe('edition lock by state category', () => {
    // Simulates the repository: the state and its category come back ONLY when the handler asks
    // for them through `relations`, so a handler that forgets the relation sees an invoice with no
    // state and the guard never fires.
    const withCategory = (code: string) =>
      findByIdService.main.mockImplementation(
        async (_id: string, constraint?: { relations?: Record<string, any> }) =>
          constraint?.relations?.state?.relations?.category
            ? { ...persisted, state: { category: { code } } }
            : persisted,
      );

    it.each(['SENT', 'ARCHIVED'])(
      'rejects the edition of an invoice in the %s category — update service NOT called',
      async (code) => {
        withCategory(code);

        await expect(
          handler.main({ id, notes: 'late edit' } as any, undefined, handlerMeta as any),
        ).rejects.toThrow(ConflictException);
        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it.each(['ENTRY', 'REVIEW', 'WAITING', 'READY_TO_SEND', 'ERROR'])(
      'accepts the edition of an invoice in the %s category',
      async (code) => {
        withCategory(code);

        await handler.main({ id, notes: 'checked' } as any, undefined, handlerMeta as any);

        expect(updateByIdService.main).toHaveBeenCalledWith(
          expect.objectContaining({ id, notes: 'checked' }),
          undefined,
          txMeta,
        );
      },
    );

    it('keeps the caller constraint on the update and the final read, whatever it asks for', async () => {
      withCategory('ENTRY');
      const constraint = { relations: { businessPartner: true } };

      await handler.main({ id, notes: 'checked' } as any, constraint as any, handlerMeta as any);

      expect(updateByIdService.main).toHaveBeenCalledWith(expect.anything(), constraint, txMeta);
      expect(findByIdService.main).toHaveBeenLastCalledWith(id, constraint, handlerMeta);
    });
  });
  describe('assignment of a supplier or a legal entity', () => {
    const account = { id: 'account-1', roles: [] };
    const assignMeta = { ...handlerMeta, currentAccount: account };
    const PARTNER_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d4aa';
    const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d4bb';
    const stored = {
      ...persisted,
      businessPartnerId: null,
      legalEntityId: null,
      supplierLegalName: 'ACME read',
      supplierTin: 'ESB70000013',
      fiscalPositionId: null,
      legalEntityLegalName: 'ENTITY read',
      legalEntityTin: 'A111',
    };

    const invoiceInState = (code: string, overrides: object = {}) =>
      findByIdService.main.mockResolvedValue({
        ...stored,
        ...overrides,
        state: { code, category: { code: 'REVIEW' } },
      });

    beforeEach(() => {
      invoiceInState('IN_REVIEW');
      findPartnerService.main.mockResolvedValue({
        id: PARTNER_ID,
        tin: 'B70000013',
        type: ['SUPPLIER'],
        purchasesFiscalPositionId: 'FP1',
        tenant: { name: 'Acme Supplies SL' },
      });
      findLegalEntityService.main.mockResolvedValue({
        id: LEGAL_ENTITY_ID,
        name: 'ACME Sur',
        legalName: 'ACME Sur SA',
        tin: 'A22222222',
      });
    });

    it('copies the master data of a changed supplier, with its trace, in one transaction and with the account', async () => {
      await handler.main(
        { id, businessPartnerId: PARTNER_ID } as any,
        undefined,
        assignMeta as any,
      );

      expect(db.transaction).toHaveBeenCalledTimes(1);
      // The rules evaluation that follows every save runs after the assignment committed.
      expect(sequence).toEqual([
        'begin',
        'update',
        'trace',
        'save',
        'commit',
        'identification rules',
        'rules',
      ]);

      const [delta, constraint, meta] = updateByIdService.main.mock.calls[0];
      expect(delta).toEqual({
        id,
        businessPartnerId: PARTNER_ID,
        supplierLegalName: 'Acme Supplies SL',
        supplierTin: 'B70000013',
        fiscalPositionId: 'FP1',
      });
      expect(constraint).toBeUndefined();
      expect(meta.repositoryOptions.transaction).toBe(tx);

      const [trace, traceMeta] = createTraceService.main.mock.calls[0];
      expect(trace).toMatchObject({
        purchaseInvoiceHeaderId: id,
        eventType: 'SUPPLIER_DATA_COPIED',
        accountId: 'account-1',
        detail: { origin: 'MANUAL_ASSIGNMENT', businessPartnerId: PARTNER_ID },
      });
      expect(traceMeta.repositoryOptions.transaction).toBe(tx);
    });

    it('lets the copied values win over the supplier values of the same payload', async () => {
      await handler.main(
        {
          id,
          businessPartnerId: PARTNER_ID,
          supplierTin: 'X123',
          supplierLegalName: 'Typed',
        } as any,
        undefined,
        assignMeta as any,
      );

      const [delta] = updateByIdService.main.mock.calls[0];
      expect(delta.supplierTin).toBe('B70000013');
      expect(delta.supplierLegalName).toBe('Acme Supplies SL');
    });

    it('copies the master data of a changed legal entity and traces it', async () => {
      await handler.main(
        { id, legalEntityId: LEGAL_ENTITY_ID } as any,
        undefined,
        assignMeta as any,
      );

      expect(updateByIdService.main.mock.calls[0][0]).toEqual({
        id,
        legalEntityId: LEGAL_ENTITY_ID,
        legalEntityLegalName: 'ACME Sur SA',
        legalEntityTin: 'A22222222',
      });
      expect(createTraceService.main.mock.calls[0][0]).toMatchObject({
        eventType: 'LEGAL_ENTITY_DATA_COPIED',
        accountId: 'account-1',
        detail: { origin: 'MANUAL_ASSIGNMENT', legalEntityId: LEGAL_ENTITY_ID },
      });
    });

    it('does not copy when the id is unchanged: the edited name is stored as sent', async () => {
      invoiceInState('IN_REVIEW', { businessPartnerId: PARTNER_ID });

      await handler.main(
        { id, businessPartnerId: PARTNER_ID, supplierLegalName: 'Corrected name' } as any,
        undefined,
        assignMeta as any,
      );

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id, supplierLegalName: 'Corrected name' },
        undefined,
        { ...assignMeta, repositoryOptions: { ...assignMeta.repositoryOptions, transaction: tx } },
      );
    });

    it('does not copy when the supplier is cleared (a null id is not an assignment)', async () => {
      invoiceInState('IN_REVIEW', { businessPartnerId: PARTNER_ID });

      await handler.main({ id, businessPartnerId: null } as any, undefined, assignMeta as any);

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('accepts a partner that is not of type SUPPLIER: the manual assignment has no type filter', async () => {
      findPartnerService.main.mockResolvedValue({
        id: PARTNER_ID,
        tin: 'C55555555',
        type: ['CUSTOMER'],
        purchasesFiscalPositionId: null,
        tenant: { name: 'Buyer SL' },
      });

      await handler.main(
        { id, businessPartnerId: PARTNER_ID } as any,
        undefined,
        assignMeta as any,
      );

      expect(updateByIdService.main.mock.calls[0][0]).toMatchObject({
        businessPartnerId: PARTNER_ID,
        supplierTin: 'C55555555',
      });
    });

    describe('release of a BLOCKED_WITHOUT_SUPPLIER invoice', () => {
      it('moves it to EXTRACTED and identifies it again, both after the update has committed', async () => {
        invoiceInState('BLOCKED_WITHOUT_SUPPLIER');

        await handler.main(
          { id, businessPartnerId: PARTNER_ID } as any,
          undefined,
          assignMeta as any,
        );

        expect(sequence).toEqual([
          'begin',
          'update',
          'trace',
          'save',
          'commit',
          'move:EXTRACTED',
          'identify',
        ]);
        expect(stateMover.moveTo).toHaveBeenCalledWith(id, 'EXTRACTED');
        // The account of the user travels, so the rules trace names who triggered the evaluation.
        expect(identificationService.main).toHaveBeenCalledWith(id, 'RE_IDENTIFICATION', account);
      });

      it('returns the invoice as the verdict left it (the final read comes after identification)', async () => {
        invoiceInState('BLOCKED_WITHOUT_SUPPLIER');
        const reads: string[] = [];
        findByIdService.main.mockImplementation(async () => {
          reads.push(sequence.at(-1) ?? 'start');
          return {
            ...stored,
            state: { code: 'BLOCKED_WITHOUT_SUPPLIER', category: { code: 'REVIEW' } },
          };
        });

        await handler.main(
          { id, businessPartnerId: PARTNER_ID } as any,
          undefined,
          assignMeta as any,
        );

        expect(reads.at(-1)).toBe('identify');
      });

      it('does not move it when only a legal entity is assigned', async () => {
        invoiceInState('BLOCKED_WITHOUT_SUPPLIER');

        await handler.main(
          { id, legalEntityId: LEGAL_ENTITY_ID } as any,
          undefined,
          assignMeta as any,
        );

        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(identificationService.main).not.toHaveBeenCalled();
      });

      it('does not move it when the supplier is cleared', async () => {
        invoiceInState('BLOCKED_WITHOUT_SUPPLIER', { businessPartnerId: PARTNER_ID });

        await handler.main({ id, businessPartnerId: null } as any, undefined, assignMeta as any);

        expect(stateMover.moveTo).not.toHaveBeenCalled();
      });

      it('does not move it, nor identify it, when the transaction fails', async () => {
        invoiceInState('BLOCKED_WITHOUT_SUPPLIER');
        createTraceService.main.mockRejectedValue(new Error('trace write failed'));

        await expect(
          handler.main({ id, businessPartnerId: PARTNER_ID } as any, undefined, assignMeta as any),
        ).rejects.toThrow('trace write failed');

        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(identificationService.main).not.toHaveBeenCalled();
      });
    });

    it.each(['IN_REVIEW', 'EXTRACTED', 'DUPLICATE'])(
      'does not move an invoice in %s when a supplier is assigned',
      async (code) => {
        invoiceInState(code);

        await handler.main(
          { id, businessPartnerId: PARTNER_ID } as any,
          undefined,
          assignMeta as any,
        );

        expect(updateByIdService.main).toHaveBeenCalled();
        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(identificationService.main).not.toHaveBeenCalled();
      },
    );
  });
  describe('re-evaluation of the rules after a manual correction', () => {
    const account = { id: 'account-1', roles: [] };
    const correctionMeta = { ...handlerMeta, currentAccount: account };
    const inState = (code: string, category = 'REVIEW') =>
      findByIdService.main.mockResolvedValue({
        ...persisted,
        businessPartnerId: null,
        state: { code, category: { code: category } },
      });

    it('runs ONLY the two rules evaluations after the save commits, identification first, with the invoice and the handler meta (account included)', async () => {
      inState('IN_REVIEW');

      await handler.main({ id, notes: 'fixed' } as any, undefined, correctionMeta as any);

      expect(sequence).toEqual([
        'begin',
        'update',
        'save',
        'commit',
        'identification rules',
        'rules',
      ]);
      expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledWith({
        invoiceId: id,
        handlerMeta: correctionMeta,
      });
      expect(rulesEvaluationService.main).toHaveBeenCalledWith({
        invoiceId: id,
        handlerMeta: correctionMeta,
      });
      expect(identificationService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('re-evaluates on every save, also one that touches no supplier or legal entity field', async () => {
      inState('EXTRACTED', 'ENTRY');

      await handler.main({ id, notes: 'a' } as any, undefined, correctionMeta as any);
      await handler.main({ id, notes: 'b' } as any, undefined, correctionMeta as any);

      expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledTimes(2);
      expect(rulesEvaluationService.main).toHaveBeenCalledTimes(2);
    });

    it('does not evaluate twice when the save releases a BLOCKED_WITHOUT_SUPPLIER invoice: the identification already includes the evaluation', async () => {
      inState('BLOCKED_WITHOUT_SUPPLIER');

      await handler.main(
        { id, businessPartnerId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4aa' } as any,
        undefined,
        correctionMeta as any,
      );

      expect(identificationService.main).toHaveBeenCalledTimes(1);
      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('does not evaluate an invoice whose edition the lock rejects', async () => {
      inState('SENT_TO_SAP', 'SENT');

      await expect(
        handler.main({ id, notes: 'late' } as any, undefined, correctionMeta as any),
      ).rejects.toThrow(ConflictException);

      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('does not evaluate when the update fails', async () => {
      inState('IN_REVIEW');
      updateByIdService.main.mockRejectedValue(new Error('update failed'));

      await expect(
        handler.main({ id, notes: 'x' } as any, undefined, correctionMeta as any),
      ).rejects.toThrow('update failed');

      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('propagates a failure of the evaluation itself', async () => {
      inState('IN_REVIEW');
      rulesEvaluationService.main.mockRejectedValue(new Error('engine down'));

      await expect(
        handler.main({ id, notes: 'x' } as any, undefined, correctionMeta as any),
      ).rejects.toThrow('engine down');
    });

    it('returns the saved invoice, read before the evaluation, when a rule deleted it', async () => {
      const saved = {
        ...persisted,
        notes: 'x',
        state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
      };
      findByIdService.main.mockImplementation(async () => {
        if (sequence.includes('rules')) throw new NotFoundException('deleted by a rule');
        return saved;
      });
      rulesEvaluationService.main.mockImplementation(async () => {
        sequence.push('rules');
        return { isDeleted: true, result: { rules: [] } };
      });

      await expect(
        handler.main({ id, notes: 'x' } as any, undefined, correctionMeta as any),
      ).resolves.toEqual(saved);
      expect(rulesEvaluationService.main).toHaveBeenCalledTimes(1);
    });

    it('returns the saved invoice when the identification of a released invoice ended with a rule deleting it', async () => {
      const saved = {
        ...persisted,
        state: { code: 'BLOCKED_WITHOUT_SUPPLIER', category: { code: 'REVIEW' } },
      };
      findByIdService.main.mockImplementation(async () => {
        if (sequence.includes('identify')) throw new NotFoundException('deleted by a rule');
        return saved;
      });
      identificationService.main.mockImplementation(async () => {
        sequence.push('identify');
        return { isDeleted: true };
      });

      await expect(
        handler.main(
          { id, businessPartnerId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4aa' } as any,
          undefined,
          correctionMeta as any,
        ),
      ).resolves.toEqual(saved);
    });
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4a0', value: 'L-1' },
    ];

    it('saves them in the same transaction as the row, after it, and before the rules re-evaluation', async () => {
      await handler.main(
        { id, notes: 'x', customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(customFieldValueService.save).toHaveBeenCalledWith(id, customFieldValues, 'update', {
        transaction: tx,
      });
      expect(sequence).toEqual([
        'begin',
        'update',
        'save',
        'commit',
        'identification rules',
        'rules',
      ]);
    });

    it('keeps them out of the row delta', async () => {
      await handler.main(
        { id, notes: 'x', customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('customFieldValues');
    });

    it('runs the store on every update, also one that sends no values (required check over the resulting state)', async () => {
      await handler.main({ id, notes: 'x' } as any, undefined, handlerMeta as any);

      expect(customFieldValueService.save).toHaveBeenCalledWith(id, undefined, 'update', {
        transaction: tx,
      });
    });

    it('does not re-evaluate the rules when a value is rejected', async () => {
      customFieldValueService.save.mockRejectedValue(new BadRequestException('bad value'));

      await expect(
        handler.main({ id, notes: 'x', customFieldValues } as any, undefined, handlerMeta as any),
      ).rejects.toThrow('bad value');
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });
  });
});
