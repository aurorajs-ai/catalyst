// The service is the one implementation of lock + payment check + master copy + post-commit
// re-evaluation that update-by-id and the review save share. The payment-method guard and the
// master-data copy are REAL (only their lookups are faked), so the assertions fail when the service
// stops calling them.
import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../../application/custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from './business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from './business-partner-portal-purchase-invoice-header-payment-method.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderEditionService', () => {
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderEditionService;

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findPaymentMethodService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const getAddressesService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };

  const tx = { marker: 'EDITION_TX' };
  const account = { id: 'account-1', roles: [] };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const accountMeta = { ...handlerMeta, currentAccount: account };
  const txMeta = {
    ...accountMeta,
    repositoryOptions: { ...handlerMeta.repositoryOptions, transaction: tx },
  };
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const PARTNER_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d4aa';
  const paymentMethodId = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';

  const stored = {
    id,
    invoiceNumber: 'PINV-2026-0001',
    businessPartnerId: null as string | null,
    legalEntityId: null,
    supplierLegalName: 'ACME read',
    supplierTin: 'ESB70000013',
    fiscalPositionId: null,
    legalEntityLegalName: 'ENTITY read',
    legalEntityTin: 'A111',
    notes: null,
    state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(stored);
    findPartnerService.main.mockResolvedValue({
      id: PARTNER_ID,
      tin: 'B70000013',
      purchasesFiscalPositionId: 'FP1',
      tenant: { name: 'Acme Supplies SL' },
    });

    getAddressesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        { provide: BusinessPartnerPortalGetPartnerAddressesService, useValue: getAddressesService },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalFindPaymentMethodByIdService,
          useValue: findPaymentMethodService,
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
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService,
          useValue: customFieldValueService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderEditionService);
  });

  describe('loadEditable', () => {
    it('reads the invoice with the category of its state, keeping the caller constraint', async () => {
      const constraint = { relations: { businessPartner: true } };

      const invoice = await service.loadEditable(id, constraint as any, handlerMeta as any);

      expect(invoice).toBe(stored);
      expect(findByIdService.main).toHaveBeenCalledWith(
        id,
        { relations: { businessPartner: true, state: { relations: { category: true } } } },
        handlerMeta,
      );
    });

    it.each(['ENTRY', 'WAITING', 'READY_TO_SEND', 'SENT', 'ARCHIVED'])(
      'rejects an invoice in the %s category with 409',
      async (code) => {
        findByIdService.main.mockResolvedValue({ ...stored, state: { category: { code } } });

        await expect(service.loadEditable(id)).rejects.toThrow(ConflictException);
      },
    );

    it('rejects an unknown invoice with 404', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(service.loadEditable(id)).rejects.toThrow(NotFoundException);
    });
  });

  describe('prepare', () => {
    it('checks the payment method only when the payload carries paymentMethodId', async () => {
      findPaymentMethodService.main.mockResolvedValue({
        id: paymentMethodId,
        direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      });

      await service.prepare({ invoice: stored as any, payload: { id, notes: 'x' } });
      expect(findPaymentMethodService.main).not.toHaveBeenCalled();

      await expect(
        service.prepare({ invoice: stored as any, payload: { id, paymentMethodId } }),
      ).rejects.toThrow(BadRequestException);
    });

    it('builds the delta with only the changed fields (Obj.diffAtomic): an unchanged value is dropped', async () => {
      const prepared = await service.prepare({
        invoice: { ...stored, notes: 'same' } as any,
        payload: { id, notes: 'same', supplierInvoiceNumber: 'F-1' },
      });

      expect(prepared.delta).toEqual({ id, supplierInvoiceNumber: 'F-1' });
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('copies the master data of a changed non-null supplier and lets the copy win over the payload', async () => {
      const prepared = await service.prepare({
        invoice: stored as any,
        payload: { id, businessPartnerId: PARTNER_ID, supplierTin: 'X123' },
        handlerMeta: accountMeta as any,
      });

      expect(prepared.delta).toEqual({
        id,
        businessPartnerId: PARTNER_ID,
        supplierLegalName: 'Acme Supplies SL',
        supplierTin: 'B70000013',
        fiscalPositionId: 'FP1',
      });
      expect(prepared.traces).toHaveLength(1);
      expect(prepared.traces[0]).toMatchObject({
        eventType: 'SUPPLIER_DATA_COPIED',
        accountId: 'account-1',
        detail: { origin: 'MANUAL_ASSIGNMENT', businessPartnerId: PARTNER_ID },
      });
    });

    it('copies the billing address of the master and traces the previous value of each address column of the invoice', async () => {
      getAddressesService.main.mockResolvedValue([
        {
          type: 'BILLING',
          isActive: true,
          isPrimary: true,
          addressLine1: 'Calle Mayor 1',
          addressLine2: null,
          city: 'Madrid',
          postalCode: '28001',
          country: { iso3166Alpha2: 'ES' },
          administrativeAreaLevel1: null,
          administrativeAreaLevel2: { name: 'Madrid' },
        },
      ]);

      const prepared = await service.prepare({
        invoice: {
          ...stored,
          supplierAddressLine1: 'Calle OCR 1',
          supplierCity: 'Ocrville',
          supplierPostalCode: '00000',
          supplierProvince: 'OCR province',
          supplierCountryCode: 'PT',
        } as any,
        payload: { id, businessPartnerId: PARTNER_ID },
        handlerMeta: accountMeta as any,
      });

      expect(prepared.delta).toMatchObject({
        supplierAddressLine1: 'Calle Mayor 1',
        supplierAddressLine2: null,
        supplierCity: 'Madrid',
        supplierPostalCode: '28001',
        supplierProvince: 'Madrid',
        supplierCountryCode: 'ES',
      });
      expect(prepared.traces[0]?.detail.fields).toEqual(
        expect.arrayContaining([
          { name: 'supplierAddressLine1', previous: 'Calle OCR 1', next: 'Calle Mayor 1' },
          { name: 'supplierCity', previous: 'Ocrville', next: 'Madrid' },
          { name: 'supplierCountryCode', previous: 'PT', next: 'ES' },
        ]),
      );
    });

    it('does not copy when the supplier is unchanged and no selection is reported', async () => {
      const prepared = await service.prepare({
        invoice: { ...stored, businessPartnerId: PARTNER_ID } as any,
        payload: { id, businessPartnerId: PARTNER_ID, notes: 'edited' },
        handlerMeta: accountMeta as any,
      });

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(prepared.traces).toEqual([]);
      expect(prepared.delta).toEqual({ id, notes: 'edited' });
    });

    it('repeats the copy, with its MANUAL_ASSIGNMENT trace, when the same supplier is selected again', async () => {
      const prepared = await service.prepare({
        invoice: { ...stored, businessPartnerId: PARTNER_ID } as any,
        payload: { id, businessPartnerId: PARTNER_ID },
        isSupplierSelected: true,
        handlerMeta: accountMeta as any,
      });

      expect(findPartnerService.main).toHaveBeenCalledTimes(1);
      expect(prepared.delta).toEqual({
        id,
        supplierLegalName: 'Acme Supplies SL',
        supplierTin: 'B70000013',
        fiscalPositionId: 'FP1',
      });
      expect(prepared.traces[0]).toMatchObject({
        eventType: 'SUPPLIER_DATA_COPIED',
        accountId: 'account-1',
        detail: { origin: 'MANUAL_ASSIGNMENT', businessPartnerId: PARTNER_ID },
      });
    });

    it('does not copy a selection that cleared the supplier (a null id is not an assignment)', async () => {
      const prepared = await service.prepare({
        invoice: { ...stored, businessPartnerId: PARTNER_ID } as any,
        payload: { id, businessPartnerId: null },
        isSupplierSelected: true,
      });

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(prepared.traces).toEqual([]);
      expect(prepared.delta).toEqual({ id, businessPartnerId: null });
    });

    it('copies the master data of a changed legal entity', async () => {
      findLegalEntityService.main.mockResolvedValue({
        id: 'le-1',
        name: 'ACME Sur',
        legalName: 'ACME Sur SA',
        tin: 'A22222222',
      });

      const prepared = await service.prepare({
        invoice: stored as any,
        payload: { id, legalEntityId: 'le-1' },
        handlerMeta: accountMeta as any,
      });

      expect(prepared.delta).toEqual({
        id,
        legalEntityId: 'le-1',
        legalEntityLegalName: 'ACME Sur SA',
        legalEntityTin: 'A22222222',
      });
      expect(prepared.traces[0]).toMatchObject({ eventType: 'LEGAL_ENTITY_DATA_COPIED' });
    });
  });

  describe('prepare: legal-entity selection', () => {
    const LEGAL_ENTITY_ID = 'le-1';
    const withLegalEntity = {
      ...stored,
      legalEntityId: LEGAL_ENTITY_ID,
      legalEntityLegalName: 'ENTITY read',
      legalEntityTin: 'A111',
    };

    beforeEach(() => {
      findLegalEntityService.main.mockResolvedValue({
        id: LEGAL_ENTITY_ID,
        name: 'ACME Sur',
        legalName: 'ACME Sur SA',
        tin: 'A22222222',
      });
    });

    it('repeats the legal-entity copy, with its MANUAL_ASSIGNMENT trace, when the same legal entity is selected again', async () => {
      const prepared = await service.prepare({
        invoice: withLegalEntity as any,
        payload: { id, legalEntityId: LEGAL_ENTITY_ID },
        isLegalEntitySelected: true,
        handlerMeta: accountMeta as any,
      });

      expect(findLegalEntityService.main).toHaveBeenCalledTimes(1);
      expect(prepared.delta).toEqual({
        id,
        legalEntityLegalName: 'ACME Sur SA',
        legalEntityTin: 'A22222222',
      });
      expect(prepared.traces).toHaveLength(1);
      expect(prepared.traces[0]).toMatchObject({
        eventType: 'LEGAL_ENTITY_DATA_COPIED',
        accountId: 'account-1',
        detail: { origin: 'MANUAL_ASSIGNMENT', legalEntityId: LEGAL_ENTITY_ID },
      });
      expect(findPartnerService.main).not.toHaveBeenCalled();
    });

    it('does not copy an unchanged legal entity when no selection is reported', async () => {
      const prepared = await service.prepare({
        invoice: withLegalEntity as any,
        payload: { id, legalEntityId: LEGAL_ENTITY_ID, notes: 'edited' },
        handlerMeta: accountMeta as any,
      });

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(prepared.traces).toEqual([]);
      expect(prepared.delta).toEqual({ id, notes: 'edited' });
    });

    it('does not copy a legal-entity selection that carries no id (a null id is not an assignment)', async () => {
      const prepared = await service.prepare({
        invoice: withLegalEntity as any,
        payload: { id, legalEntityId: null },
        isLegalEntitySelected: true,
      });

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(prepared.traces).toEqual([]);
    });

    it('assigns a legal entity to an invoice without one, and a supplier selection does not copy it', async () => {
      const prepared = await service.prepare({
        invoice: stored as any,
        payload: { id, legalEntityId: LEGAL_ENTITY_ID },
        isLegalEntitySelected: true,
        isSupplierSelected: false,
        handlerMeta: accountMeta as any,
      });

      expect(prepared.delta).toEqual({
        id,
        legalEntityId: LEGAL_ENTITY_ID,
        legalEntityLegalName: 'ACME Sur SA',
        legalEntityTin: 'A22222222',
      });
      expect(prepared.traces.map(({ eventType }) => eventType)).toEqual([
        'LEGAL_ENTITY_DATA_COPIED',
      ]);
    });

    it('does not copy the legal entity when only the supplier is selected', async () => {
      const prepared = await service.prepare({
        invoice: { ...withLegalEntity, businessPartnerId: PARTNER_ID } as any,
        payload: { id, businessPartnerId: PARTNER_ID, legalEntityId: LEGAL_ENTITY_ID },
        isSupplierSelected: true,
        handlerMeta: accountMeta as any,
      });

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(prepared.traces.map(({ eventType }) => eventType)).toEqual(['SUPPLIER_DATA_COPIED']);
    });
  });

  describe('persist', () => {
    it('writes the row, the copy traces and the custom-field values with the given transaction', async () => {
      const prepared = await service.prepare({
        invoice: stored as any,
        payload: { id, businessPartnerId: PARTNER_ID },
        handlerMeta: accountMeta as any,
      });
      const customFieldValues = [{ definitionId: 'd1', valueText: 'v' }];
      const constraint = { relations: { businessPartner: true } };

      await service.persist(prepared, {
        customFieldValues: customFieldValues as any,
        constraint: constraint as any,
        handlerMeta: accountMeta as any,
        tx: tx as any,
      });

      expect(updateByIdService.main).toHaveBeenCalledWith(prepared.delta, constraint, txMeta);
      expect(createTraceService.main).toHaveBeenCalledWith(prepared.traces[0], txMeta);
      expect(customFieldValueService.save).toHaveBeenCalledWith(id, customFieldValues, 'update', {
        transaction: tx,
      });
    });
  });

  describe('afterCommit', () => {
    const prepareFor = (invoice: object, payload: object) =>
      service.prepare({ invoice: invoice as any, payload: { id, ...payload } as any });

    it('only re-reads the saved invoice, with the caller constraint and handler meta: a save runs no rules and moves nothing', async () => {
      const prepared = await prepareFor(stored, { notes: 'x' });
      const after = { ...stored, notes: 'x' };
      findByIdService.main.mockResolvedValue(after);
      const constraint = { relations: { businessPartner: true } };

      const result = await service.afterCommit(prepared, {
        constraint: constraint as any,
        handlerMeta: accountMeta as any,
      });

      expect(result).toBe(after);
      expect(findByIdService.main).toHaveBeenCalledTimes(1);
      expect(findByIdService.main).toHaveBeenCalledWith(id, constraint, accountMeta);
    });

    it('does the same when a supplier was assigned: the invoice keeps its state and issues until it is reprocessed', async () => {
      const prepared = await prepareFor(stored, { businessPartnerId: PARTNER_ID });
      findByIdService.main.mockResolvedValue(stored);

      await service.afterCommit(prepared, { handlerMeta: accountMeta as any });

      expect(findByIdService.main).toHaveBeenCalledTimes(1);
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('depends on neither the rules evaluation, the identification nor the state mover', () => {
      const names = (
        Reflect.getMetadata(
          'design:paramtypes',
          BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
        ) as Array<{ name: string }>
      ).map((dependency) => dependency.name);

      expect(names).not.toContain(
        'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService',
      );
      expect(names).not.toContain('BusinessPartnerPortalPurchaseInvoiceIdentificationService');
      expect(names).not.toContain('BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService');
    });
  });
});
