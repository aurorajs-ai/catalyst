// A purchase invoice header may only reference an OUTGOING payment method. On update the
// guard runs only when the payload carries paymentMethodId. These specs use the REAL guard
// service (only the payment-method lookup is faked), so removing the guard call from the
// handler makes them fail.
import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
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
  const getAddressesService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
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
  // An invoice in review: the only kind (with one in error) the edition lock lets through.
  const persisted = {
    id,
    invoiceNumber: 'PINV-2026-0001',
    paymentMethodId: null,
    notes: null,
    state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
  };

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
    customFieldValueService.save.mockImplementation(async () => {
      sequence.push('save');
    });

    getAddressesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        // The real edition: the handler delegates the lock, the copy and the post-commit steps to it.
        BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
        // The real copy: the values asserted below are what it computes from the masters.
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        { provide: BusinessPartnerPortalGetPartnerAddressesService, useValue: getAddressesService },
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
    // state and the lock rejects it.
    const withCategory = (code: string) =>
      findByIdService.main.mockImplementation(
        async (_id: string, constraint?: { relations?: Record<string, any> }) =>
          constraint?.relations?.state?.relations?.category
            ? { ...persisted, state: { category: { code } } }
            : { ...persisted, state: undefined },
      );

    it.each(['ENTRY', 'WAITING', 'READY_TO_SEND', 'SENT', 'ARCHIVED'])(
      'rejects the edition of an invoice in the %s category — update service NOT called',
      async (code) => {
        withCategory(code);

        await expect(
          handler.main({ id, notes: 'late edit' } as any, undefined, handlerMeta as any),
        ).rejects.toThrow(ConflictException);
        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it.each(['REVIEW', 'ERROR'])(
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
      withCategory('REVIEW');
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
      expect(sequence).toEqual(['begin', 'update', 'trace', 'save', 'commit']);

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

    it.each(['IN_REVIEW', 'EXTRACTED', 'BLOCKED'])(
      'assigning a supplier to an invoice in %s changes no state and no issue: the reviewer reprocesses',
      async (code) => {
        invoiceInState(code);

        await handler.main(
          { id, businessPartnerId: PARTNER_ID } as any,
          undefined,
          assignMeta as any,
        );

        const delta = updateByIdService.main.mock.calls[0][0];
        expect(delta).not.toHaveProperty('stateId');
        expect(delta).not.toHaveProperty('issues');
        expect(sequence).toEqual(['begin', 'update', 'trace', 'save', 'commit']);
      },
    );
  });

  describe('a save only saves', () => {
    const account = { id: 'account-1', roles: [] };
    const correctionMeta = { ...handlerMeta, currentAccount: account };

    it('stores the data and runs nothing after the commit: no rules table, no check, no move', async () => {
      findByIdService.main.mockResolvedValue({
        ...persisted,
        state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
      });

      await handler.main({ id, notes: 'fixed' } as any, undefined, correctionMeta as any);

      expect(sequence).toEqual(['begin', 'update', 'save', 'commit']);
    });

    it('returns the invoice as stored, read after the commit', async () => {
      const stored = {
        ...persisted,
        notes: 'fixed',
        state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
      };
      findByIdService.main.mockResolvedValue(stored);

      await expect(
        handler.main({ id, notes: 'fixed' } as any, undefined, correctionMeta as any),
      ).resolves.toEqual(stored);
    });

    it('does not touch an invoice whose edition the lock rejects', async () => {
      findByIdService.main.mockResolvedValue({
        ...persisted,
        state: { code: 'SENT', category: { code: 'SENT' } },
      });

      await expect(
        handler.main({ id, notes: 'late' } as any, undefined, correctionMeta as any),
      ).rejects.toThrow(ConflictException);

      expect(sequence).toEqual([]);
    });
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4a0', value: 'L-1' },
    ];

    it('saves them in the same transaction as the row, after it', async () => {
      await handler.main(
        { id, notes: 'x', customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(customFieldValueService.save).toHaveBeenCalledWith(id, customFieldValues, 'update', {
        transaction: tx,
      });
      expect(sequence).toEqual(['begin', 'update', 'save', 'commit']);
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

    it('fails the save when a value is rejected', async () => {
      customFieldValueService.save.mockRejectedValue(new BadRequestException('bad value'));

      await expect(
        handler.main({ id, notes: 'x', customFieldValues } as any, undefined, handlerMeta as any),
      ).rejects.toThrow('bad value');
    });
  });
});
