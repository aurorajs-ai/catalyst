// The service is the one implementation of lock + payment check + master copy + post-commit
// re-evaluation that update-by-id and the review save share. The payment-method guard and the
// master-data copy are REAL (only their lookups are faked), so the assertions fail when the service
// stops calling them.
import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../../application/custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from './business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from './business-partner-portal-purchase-invoice-header-payment-method.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from './business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderEditionService', () => {
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderEditionService;

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findPaymentMethodService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const identificationService = { main: vi.fn() };
  const rulesEvaluationService = { identifySupplier: vi.fn(), main: vi.fn() };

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
    rulesEvaluationService.identifySupplier.mockResolvedValue({ isSupplierAssociated: false });
    rulesEvaluationService.main.mockResolvedValue({ isDeleted: false });
    identificationService.main.mockResolvedValue({ isDeleted: false });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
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

    it.each(['SENT', 'ARCHIVED'])(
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

    it('releases a BLOCKED_WITHOUT_SUPPLIER invoice that got a supplier: moves it and identifies it, no direct evaluation of either table', async () => {
      const blocked = {
        ...stored,
        state: { code: 'BLOCKED_WITHOUT_SUPPLIER', category: { code: 'REVIEW' } },
      };
      const prepared = await prepareFor(blocked, { businessPartnerId: PARTNER_ID });

      await service.afterCommit(prepared, { handlerMeta: accountMeta as any });

      expect(stateMover.moveTo).toHaveBeenCalledWith(id, 'EXTRACTED');
      expect(identificationService.main).toHaveBeenCalledWith(id, 'RE_IDENTIFICATION', account);
      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('does not release a blocked invoice when no supplier was assigned', async () => {
      const blocked = {
        ...stored,
        state: { code: 'BLOCKED_WITHOUT_SUPPLIER', category: { code: 'REVIEW' } },
      };
      const prepared = await prepareFor(blocked, { notes: 'x' });

      await service.afterCommit(prepared, { handlerMeta: accountMeta as any });

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(identificationService.main).not.toHaveBeenCalled();
      expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledTimes(1);
      expect(rulesEvaluationService.main).toHaveBeenCalledTimes(1);
    });

    it('evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save', async () => {
      const sequence: string[] = [];
      rulesEvaluationService.identifySupplier.mockImplementation(async () => {
        sequence.push('identification');
        return { isSupplierAssociated: false };
      });
      rulesEvaluationService.main.mockImplementation(async () => {
        sequence.push('business');
        return { isDeleted: false };
      });
      const prepared = await prepareFor(stored, { businessPartnerId: PARTNER_ID });

      await service.afterCommit(prepared, { handlerMeta: accountMeta as any });

      expect(sequence).toEqual(['identification', 'business']);
      expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledWith({
        invoiceId: id,
        handlerMeta: accountMeta,
      });
      expect(rulesEvaluationService.main).toHaveBeenCalledWith({
        invoiceId: id,
        handlerMeta: accountMeta,
      });
      // A save is never the first evaluation after step 2: a discrepancy must not survive it.
      expect(rulesEvaluationService.main.mock.calls[0][0]).not.toHaveProperty('stepTwoFieldReads');
      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(identificationService.main).not.toHaveBeenCalled();
    });

    it('does not evaluate the business table when the identification evaluation fails', async () => {
      rulesEvaluationService.identifySupplier.mockRejectedValue(new Error('identification failed'));
      const prepared = await prepareFor(stored, { notes: 'x' });

      await expect(
        service.afterCommit(prepared, { handlerMeta: accountMeta as any }),
      ).rejects.toThrow('identification failed');

      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('returns the invoice read after the evaluation, with the caller constraint', async () => {
      const prepared = await prepareFor(stored, { notes: 'x' });
      const after = { ...stored, notes: 'after rules' };
      findByIdService.main.mockResolvedValueOnce(stored).mockResolvedValueOnce(after);
      const constraint = { relations: { businessPartner: true } };

      const result = await service.afterCommit(prepared, {
        constraint: constraint as any,
        handlerMeta: accountMeta as any,
      });

      expect(result).toEqual({ isDeleted: false, invoice: after });
      expect(findByIdService.main).toHaveBeenLastCalledWith(id, constraint, accountMeta);
    });

    it.each([
      [
        'the rules evaluation',
        () => rulesEvaluationService.main.mockResolvedValue({ isDeleted: true }),
      ],
      [
        'the identification',
        () => identificationService.main.mockResolvedValue({ isDeleted: true }),
      ],
    ])(
      'reports isDeleted and returns the invoice read BEFORE %s when a rule deleted it',
      async (_name, arrange) => {
        const blocked = {
          ...stored,
          state: { code: 'BLOCKED_WITHOUT_SUPPLIER', category: { code: 'REVIEW' } },
        };
        const prepared = await prepareFor(
          _name === 'the identification' ? blocked : stored,
          _name === 'the identification' ? { businessPartnerId: PARTNER_ID } : { notes: 'x' },
        );
        const saved = { ...stored, notes: 'saved' };
        arrange();
        findByIdService.main
          .mockResolvedValueOnce(saved)
          .mockRejectedValue(new NotFoundException('deleted'));

        const result = await service.afterCommit(prepared, { handlerMeta: accountMeta as any });

        expect(result).toEqual({ isDeleted: true, invoice: saved });
      },
    );
  });
});
