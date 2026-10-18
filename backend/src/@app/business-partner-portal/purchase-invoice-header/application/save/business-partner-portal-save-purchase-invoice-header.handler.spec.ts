// The save is the single write door of the review screen: lock before any write, one transaction for
// the header delta, the line plan, the custom-field values and the copy traces, and after the commit
// only the rules evaluation. The pure pieces (derivation, input builder, planner) and the shared
// edition service are REAL, so these cases pin the orchestration: every collaborator that writes is
// a recorder that notes WHEN it ran and WITH WHICH transaction handle.
import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum as EventType,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  type BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/delete/business-partner-portal-delete-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/create/business-partner-portal-create-purchase-invoice-position.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService } from '@app/business-partner-portal/purchase-invoice-position/application/custom-field-value/business-partner-portal-purchase-invoice-position-custom-field-value.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/delete/business-partner-portal-delete-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/create/business-partner-portal-create-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/delete/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from '../../shared/services/business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '../../shared/services/business-partner-portal-purchase-invoice-header-payment-method.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '../../shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '../../shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalPurchaseInvoiceReviewContextService } from '../../shared/services/business-partner-portal-purchase-invoice-review-context.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';
import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler } from '../preview/business-partner-portal-preview-purchase-invoice-header.handler.js';
import { BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler } from './business-partner-portal-save-purchase-invoice-header.handler.js';

const uid = (suffix: string) => `f47ac10b-58cc-4372-a567-0e02b2c3${suffix}`;
const INVOICE_ID = uid('d479');
const LEGAL_ENTITY_ID = uid('d4a1');
const OTHER_LEGAL_ENTITY_ID = uid('d4a2');
const PARTNER_ID = uid('d4b1');
const VAT_ID = uid('d4f1');
const POS_KEEP = uid('d4c2');
const POS_OLD = uid('d4c1');
const POS_NEW = uid('d4c3');
const PTX_KEEP = uid('d4d2');
const PTX_OLD = uid('d4d1');
const PTX_NEW = uid('d4d3');
const BRK_VAT = uid('d4e2');
const BRK_OLD = uid('d4e1');

describe('BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler', () => {
  let handler: BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler;
  let sequence: string[];
  /** The transaction handle each write was given, by label. */
  let handles: Record<string, unknown>;

  const tx = { marker: 'SAVE_TX' };
  const db = { transaction: vi.fn() };
  const contextService = { load: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findPaymentMethodService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const headerCustomFieldService = { save: vi.fn() };
  const positionCustomFieldService = { save: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const identificationService = { main: vi.fn() };
  const rulesEvaluationService = { identifySupplier: vi.fn(), main: vi.fn() };
  const createPosition = { main: vi.fn() };
  const updatePosition = { main: vi.fn() };
  const deletePosition = { main: vi.fn() };
  const createPositionTax = { main: vi.fn() };
  const updatePositionTax = { main: vi.fn() };
  const deletePositionTax = { main: vi.fn() };
  const createBreakdown = { main: vi.fn() };
  const updateBreakdown = { main: vi.fn() };
  const deleteBreakdown = { main: vi.fn() };

  const account = { id: 'account-1', roles: [] } as never as AuthenticatedAccount;
  const handlerMeta = {
    timezone: 'UTC',
    repositoryOptions: { auditing: null },
    currentAccount: account,
  };

  const VAT = {
    id: VAT_ID,
    code: 'VAT21',
    percentage: 21,
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    fiscalPositionIds: [],
  };

  /** Numeric columns come back from Drizzle as strings: the stored invoice is deliberately so. */
  const storedInvoice = (overrides: object = {}) => ({
    id: INVOICE_ID,
    invoiceNumber: '2026/000001',
    legalEntityId: LEGAL_ENTITY_ID,
    businessPartnerId: null,
    legalEntityLegalName: 'ENTITY read',
    legalEntityTin: 'A111',
    supplierLegalName: 'ACME read',
    supplierTin: 'B111',
    fiscalPositionId: null,
    notes: null,
    subtotal: '0.00',
    taxAmount: '0.00',
    totalAmount: '121.00',
    hasManualTaxAmounts: true,
    state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
    ...overrides,
  });

  const readContext = (overrides: object = {}) => ({
    invoice: storedInvoice(),
    readTotalAmount: 121,
    legalEntity: {
      administrativeAreaLevel1Id: null,
      sendWithUnmatchedTaxes: false,
      rowAmountTolerance: 0.02,
      totalAmountTolerance: 0.1,
    },
    catalog: [VAT],
    readBreakdowns: [],
    stored: {
      positions: [
        { id: POS_KEEP, positionNumber: 1, description: 'Kept', positionTotal: 50 },
        { id: POS_OLD, positionNumber: 2, description: 'Gone', positionTotal: 10 },
      ],
      positionTaxes: [
        {
          id: PTX_KEEP,
          purchaseInvoicePositionId: POS_KEEP,
          taxId: VAT_ID,
          label: null,
          percentage: 21,
          amount: 10.5,
        },
        {
          id: PTX_OLD,
          purchaseInvoicePositionId: POS_OLD,
          taxId: VAT_ID,
          label: null,
          percentage: 21,
          amount: 2.1,
        },
      ],
      breakdowns: [
        { id: BRK_VAT, taxId: VAT_ID, label: null, percentage: 21, base: 60, amount: 12.6 },
        { id: BRK_OLD, taxId: null, label: 'Tasa', percentage: 7, base: 10, amount: 0.7 },
      ],
    },
    supplierTin: { read: null, master: null },
    customerTin: { hasLegalEntity: true, read: null },
    ...overrides,
  });

  /** A new line first and the kept line second: the kept one is reordered and re-amounted. */
  const payload = (
    overrides: Partial<BusinessPartnerPortalSavePurchaseInvoiceHeaderInput> = {},
  ): BusinessPartnerPortalSavePurchaseInvoiceHeaderInput => ({
    id: INVOICE_ID,
    notes: 'reviewed',
    hasManualTaxAmounts: false,
    isSupplierSelected: false,
    isLegalEntitySelected: false,
    customFieldValues: [{ definitionId: uid('d4aa'), value: 'header value' }],
    positions: [
      {
        id: POS_NEW,
        description: 'New line',
        positionTotal: 40,
        taxes: [{ id: PTX_NEW, taxId: VAT_ID }],
        customFieldValues: [{ definitionId: uid('d4ab'), value: 'line value' }],
      },
      {
        id: POS_KEEP,
        description: 'Kept',
        positionTotal: 60,
        taxes: [{ id: PTX_KEEP, taxId: VAT_ID }],
      },
    ],
    taxBreakdownAmounts: [],
    ...overrides,
  });

  const txOf = (call: unknown[]) =>
    (call.at(-1) as { repositoryOptions?: { transaction?: unknown } })?.repositoryOptions
      ?.transaction;

  /** Makes a mock record `label` in the sequence, and the handle it was given. */
  const record = (mock: ReturnType<typeof vi.fn>, label: string, result?: unknown) =>
    mock.mockImplementation(async (...args: unknown[]) => {
      sequence.push(label);
      handles[label] = txOf(args);
      return result;
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    handles = {};

    findByIdService.main.mockResolvedValue(storedInvoice());
    contextService.load.mockResolvedValue(readContext());
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });
    updateByIdService.main.mockImplementation(async (...args: unknown[]) => {
      sequence.push('header');
      handles.header = txOf(args);
    });
    createTraceService.main.mockImplementation(async (...args: unknown[]) => {
      sequence.push('trace');
      handles.trace = txOf(args);
    });
    headerCustomFieldService.save.mockImplementation(async (...args: unknown[]) => {
      sequence.push('header-custom-fields');
      handles['header-custom-fields'] = (args[3] as { transaction?: unknown })?.transaction;
    });
    positionCustomFieldService.save.mockImplementation(async (...args: unknown[]) => {
      sequence.push(`position-custom-fields:${args[0]}`);
      handles[`position-custom-fields:${args[0]}`] = (args[3] as { transaction?: unknown })
        ?.transaction;
    });
    record(deleteBreakdown.main, 'delete:breakdown');
    record(deletePositionTax.main, 'delete:position-tax');
    record(deletePosition.main, 'delete:position');
    record(createPosition.main, 'create:position');
    record(createPositionTax.main, 'create:position-tax');
    record(createBreakdown.main, 'create:breakdown');
    record(updatePosition.main, 'update:position');
    record(updatePositionTax.main, 'update:position-tax');
    record(updateBreakdown.main, 'update:breakdown');
    stateMover.moveTo.mockImplementation(async () => {
      sequence.push('move');
    });
    identificationService.main.mockImplementation(async () => {
      sequence.push('identify');
      return { isDeleted: false };
    });
    rulesEvaluationService.identifySupplier.mockImplementation(async () => {
      sequence.push('identification rules');
      return { isSupplierAssociated: false };
    });
    rulesEvaluationService.main.mockImplementation(async () => {
      sequence.push('rules');
      return { isDeleted: false };
    });
    findPartnerService.main.mockResolvedValue({
      id: PARTNER_ID,
      tin: 'B70000013',
      purchasesFiscalPositionId: null,
      tenant: { name: 'Acme Supplies SL' },
    });
    findLegalEntityService.main.mockResolvedValue({
      id: OTHER_LEGAL_ENTITY_ID,
      name: 'ACME Sur',
      legalName: 'ACME Sur SA',
      tin: 'A22222222',
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler,
        // The real edition: the save shares the lock, the copy and the post-commit steps with it.
        BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceReviewContextService,
          useValue: contextService,
        },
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
          useValue: headerCustomFieldService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService,
          useValue: positionCustomFieldService,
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
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoicePositionService,
          useValue: createPosition,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService,
          useValue: updatePosition,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService,
          useValue: deletePosition,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
          useValue: createPositionTax,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
          useValue: updatePositionTax,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService,
          useValue: deletePositionTax,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService,
          useValue: createBreakdown,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
          useValue: updateBreakdown,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService,
          useValue: deleteBreakdown,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler);
  });

  const writers = () => [
    updateByIdService,
    createTraceService,
    deleteBreakdown,
    deletePositionTax,
    deletePosition,
    createPosition,
    createPositionTax,
    createBreakdown,
    updatePosition,
    updatePositionTax,
    updateBreakdown,
  ];

  describe('before any write', () => {
    it('rejects a locked invoice with 409 and writes, evaluates and even reads the context never', async () => {
      findByIdService.main.mockResolvedValue(
        storedInvoice({ state: { code: 'SENT_TO_SAP', category: { code: 'SENT' } } }),
      );

      await expect(handler.main(payload(), handlerMeta)).rejects.toThrow(ConflictException);

      expect(db.transaction).not.toHaveBeenCalled();
      expect(contextService.load).not.toHaveBeenCalled();
      for (const writer of writers()) expect(writer.main).not.toHaveBeenCalled();
      expect(headerCustomFieldService.save).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(identificationService.main).not.toHaveBeenCalled();
    });

    it('rejects a field-schema violation with 400 before the lock read and before the first write', async () => {
      const tooLong = payload();
      tooLong.positions[0].description = 'x'.repeat(511);

      // `@ApplySchema` throws before `main()` runs, synchronously; the transport awaits it as a rejection.
      await expect(async () => handler.main(tooLong, handlerMeta)).rejects.toThrow(
        BadRequestException,
      );

      expect(findByIdService.main).not.toHaveBeenCalled();
      expect(db.transaction).not.toHaveBeenCalled();
      for (const writer of writers()) expect(writer.main).not.toHaveBeenCalled();
    });

    it('rejects an INCOMING payment method with 400 before the transaction opens', async () => {
      findPaymentMethodService.main.mockResolvedValue({ id: uid('d4a9'), direction: 'INCOMING' });

      await expect(
        handler.main(payload({ paymentMethodId: uid('d4a9') }), handlerMeta),
      ).rejects.toThrow(BadRequestException);

      expect(db.transaction).not.toHaveBeenCalled();
      for (const writer of writers()) expect(writer.main).not.toHaveBeenCalled();
    });
  });

  describe('one transaction', () => {
    it('writes the header, the plan and the custom-field values inside ONE transaction, in the plan order, and evaluates the rules after the commit', async () => {
      await handler.main(payload(), handlerMeta);

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual([
        'begin',
        'header',
        'header-custom-fields',
        // children first on deletion
        'delete:breakdown',
        'delete:position-tax',
        'delete:position',
        // parents first on creation
        'create:position',
        'create:position-tax',
        'update:position',
        'update:position-tax',
        'update:breakdown',
        `position-custom-fields:${POS_NEW}`,
        `position-custom-fields:${POS_KEEP}`,
        'commit',
        'identification rules',
        'rules',
      ]);
    });

    it('hands the transaction to every write, so a failure rolls the whole save back', async () => {
      await handler.main(payload(), handlerMeta);

      expect(Object.keys(handles).sort()).toEqual(
        [
          'header',
          'header-custom-fields',
          'delete:breakdown',
          'delete:position-tax',
          'delete:position',
          'create:position',
          'create:position-tax',
          'update:position',
          'update:position-tax',
          'update:breakdown',
          `position-custom-fields:${POS_NEW}`,
          `position-custom-fields:${POS_KEEP}`,
        ].sort(),
      );
      for (const handle of Object.values(handles)) expect(handle).toBe(tx);
    });

    it('a failing child write rejects the save, keeps the commit from happening and runs no evaluation', async () => {
      createPositionTax.main.mockRejectedValue(new Error('line tax write failed'));

      await expect(handler.main(payload(), handlerMeta)).rejects.toThrow('line tax write failed');

      expect(sequence).not.toContain('commit');
      expect(sequence).not.toContain('rules');
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      // The writes that already ran did so on the transaction that never committed.
      expect(handles.header).toBe(tx);
    });

    it('stores the deleted, created and updated rows the plan says, each with its complete values', async () => {
      await handler.main(payload(), handlerMeta);

      expect(deleteBreakdown.main).toHaveBeenCalledWith(BRK_OLD, undefined, expect.anything());
      expect(deletePositionTax.main).toHaveBeenCalledWith(PTX_OLD, undefined, expect.anything());
      expect(deletePosition.main).toHaveBeenCalledWith(POS_OLD, undefined, expect.anything());
      expect(createPosition.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: POS_NEW,
          purchaseInvoiceHeaderId: INVOICE_ID,
          positionNumber: 1,
          description: 'New line',
          positionTotal: 40,
        }),
        expect.anything(),
      );
      expect(createPositionTax.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: PTX_NEW,
          purchaseInvoicePositionId: POS_NEW,
          taxId: VAT_ID,
          percentage: 21,
          amount: 8.4,
        }),
        expect.anything(),
      );
      expect(updatePosition.main).toHaveBeenCalledWith(
        { id: POS_KEEP, positionNumber: 2, positionTotal: 60 },
        undefined,
        expect.anything(),
      );
      expect(updateBreakdown.main).toHaveBeenCalledWith(
        { id: BRK_VAT, base: 100, amount: 21 },
        undefined,
        expect.anything(),
      );
    });

    it('saves the custom-field values of the header and of each line with the transaction', async () => {
      await handler.main(payload(), handlerMeta);

      expect(headerCustomFieldService.save).toHaveBeenCalledWith(
        INVOICE_ID,
        [{ definitionId: uid('d4aa'), value: 'header value' }],
        'update',
        { transaction: tx },
      );
      expect(positionCustomFieldService.save).toHaveBeenCalledWith(
        POS_NEW,
        [{ definitionId: uid('d4ab'), value: 'line value' }],
        'update',
        { transaction: tx },
      );
      expect(positionCustomFieldService.save).toHaveBeenCalledWith(POS_KEEP, undefined, 'update', {
        transaction: tx,
      });
    });
  });

  describe('the header delta', () => {
    it('carries the derived subtotal and taxAmount and the flag, and drops the unchanged', async () => {
      await handler.main(payload(), handlerMeta);

      expect(updateByIdService.main).toHaveBeenCalledWith(
        {
          id: INVOICE_ID,
          notes: 'reviewed',
          subtotal: 100,
          taxAmount: 21,
          hasManualTaxAmounts: false,
        },
        undefined,
        expect.anything(),
      );
    });

    it('stores the derived total, not the read one: a stored total that differs from the derived is replaced', async () => {
      findByIdService.main.mockResolvedValue(storedInvoice({ totalAmount: '130.00' }));

      await handler.main(payload(), handlerMeta);

      expect(updateByIdService.main.mock.calls[0][0]).toMatchObject({ totalAmount: 121 });
    });

    it('omits subtotal and taxAmount when the derived ones equal the stored (numeric strings from Drizzle)', async () => {
      const stored = storedInvoice({
        subtotal: '100.00',
        taxAmount: '21.00',
        totalAmount: '121.00',
      });
      findByIdService.main.mockResolvedValue(stored);
      contextService.load.mockResolvedValue(readContext({ invoice: stored }));

      await handler.main(payload(), handlerMeta);

      const delta = updateByIdService.main.mock.calls[0][0];
      expect(delta).not.toHaveProperty('subtotal');
      expect(delta).not.toHaveProperty('taxAmount');
      expect(delta).not.toHaveProperty('totalAmount');
    });

    it('never writes what the client does not own: no lines, flags or breakdown amounts leak into the row', async () => {
      await handler.main(payload(), handlerMeta);

      const delta = updateByIdService.main.mock.calls[0][0];
      for (const key of [
        'positions',
        'taxBreakdownAmounts',
        'isSupplierSelected',
        'isLegalEntitySelected',
        'customFieldValues',
      ]) {
        expect(delta).not.toHaveProperty(key);
      }
    });
  });

  describe('derived values equal the preview', () => {
    it('stores exactly the line-tax amounts, breakdown rows and subtotal the preview of the same edit returned', async () => {
      const edit = payload();
      // A stored total that differs from the derived one, so the delta carries it.
      findByIdService.main.mockResolvedValue(storedInvoice({ totalAmount: '130.00' }));
      const previewPayload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput = {
        id: edit.id,
        hasManualTaxAmounts: edit.hasManualTaxAmounts,
        positions: edit.positions.map(({ id, positionTotal, taxes }) => ({
          id,
          positionTotal,
          taxes,
        })),
        taxBreakdownAmounts: edit.taxBreakdownAmounts,
      };
      const preview = await new BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler(
        contextService as never,
      ).main(previewPayload, handlerMeta);

      await handler.main(edit, handlerMeta);

      const delta = updateByIdService.main.mock.calls[0][0];
      expect(delta.subtotal).toBe(preview.subtotal);
      expect(delta.taxAmount).toBe(preview.taxAmount);
      expect(delta.totalAmount).toBe(preview.totalAmount);
      const created = createPositionTax.main.mock.calls[0][0];
      expect(created.amount).toBe(
        preview.positions.find(({ id }) => id === POS_NEW)!.taxes[0].amount,
      );
      const updated = updatePositionTax.main.mock.calls[0][0];
      expect(updated.amount).toBe(
        preview.positions.find(({ id }) => id === POS_KEEP)!.taxes[0].amount,
      );
      const breakdown = updateBreakdown.main.mock.calls[0][0];
      expect(breakdown).toMatchObject({
        base: preview.taxBreakdowns[0].base,
        amount: preview.taxBreakdowns[0].amount,
      });
    });
  });

  describe('legal entity and supplier selection', () => {
    it('derives from the legal entity of the payload and copies its master data when it is selected, even unchanged', async () => {
      const sameLegalEntity = storedInvoice();
      findByIdService.main.mockResolvedValue(sameLegalEntity);

      await handler.main(
        payload({ legalEntityId: LEGAL_ENTITY_ID, isLegalEntitySelected: true }),
        handlerMeta,
      );

      expect(contextService.load).toHaveBeenCalledWith(
        INVOICE_ID,
        { businessPartnerId: undefined, legalEntityId: LEGAL_ENTITY_ID },
        handlerMeta,
      );
      expect(updateByIdService.main.mock.calls[0][0]).toMatchObject({
        legalEntityLegalName: 'ACME Sur SA',
        legalEntityTin: 'A22222222',
      });
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventType.LEGAL_ENTITY_DATA_COPIED,
          detail: expect.objectContaining({ origin: 'MANUAL_ASSIGNMENT' }),
        }),
        expect.anything(),
      );
    });

    it('assigns a legal entity to an invoice that has none, and reads the context with it', async () => {
      findByIdService.main.mockResolvedValue(storedInvoice({ legalEntityId: null }));

      await handler.main(
        payload({ legalEntityId: OTHER_LEGAL_ENTITY_ID, isLegalEntitySelected: true }),
        handlerMeta,
      );

      expect(contextService.load).toHaveBeenCalledWith(
        INVOICE_ID,
        expect.objectContaining({ legalEntityId: OTHER_LEGAL_ENTITY_ID }),
        handlerMeta,
      );
      expect(updateByIdService.main.mock.calls[0][0]).toMatchObject({
        legalEntityId: OTHER_LEGAL_ENTITY_ID,
        legalEntityLegalName: 'ACME Sur SA',
      });
    });

    it('a null legalEntityId keeps the stored one: the row is not written with a null and nothing is copied', async () => {
      await handler.main(
        payload({ legalEntityId: null, isLegalEntitySelected: true }),
        handlerMeta,
      );

      expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('legalEntityId');
      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('an untouched selector copies nothing', async () => {
      await handler.main(payload(), handlerMeta);

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('re-selecting the same supplier repeats the copy with the trace of the reviewer', async () => {
      findByIdService.main.mockResolvedValue(storedInvoice({ businessPartnerId: PARTNER_ID }));

      await handler.main(
        payload({ businessPartnerId: PARTNER_ID, isSupplierSelected: true }),
        handlerMeta,
      );

      expect(updateByIdService.main.mock.calls[0][0]).toMatchObject({
        supplierLegalName: 'Acme Supplies SL',
        supplierTin: 'B70000013',
      });
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventType.SUPPLIER_DATA_COPIED,
          accountId: 'account-1',
        }),
        expect.anything(),
      );
    });
  });

  describe('after the commit', () => {
    it('only evaluates the two rules tables, identification first: it neither moves the invoice nor identifies it again', async () => {
      await handler.main(payload(), handlerMeta);

      expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledTimes(1);
      expect(rulesEvaluationService.main).toHaveBeenCalledTimes(1);
      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(identificationService.main).not.toHaveBeenCalled();
      expect(sequence.indexOf('commit')).toBeLessThan(sequence.indexOf('identification rules'));
      expect(sequence.indexOf('identification rules')).toBeLessThan(sequence.indexOf('rules'));
    });

    it('releases a BLOCKED_WITHOUT_SUPPLIER invoice that got a supplier: moves it and identifies it, without a separate evaluation', async () => {
      findByIdService.main.mockResolvedValue(
        storedInvoice({
          state: { code: 'BLOCKED_WITHOUT_SUPPLIER', category: { code: 'REVIEW' } },
        }),
      );

      await handler.main(payload({ businessPartnerId: PARTNER_ID }), handlerMeta);

      expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'EXTRACTED');
      expect(identificationService.main).toHaveBeenCalledWith(
        INVOICE_ID,
        'RE_IDENTIFICATION',
        account,
      );
      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('returns the saved invoice when a rule deleted it', async () => {
      const saved = storedInvoice({ notes: 'saved before the rule ran' });
      findByIdService.main
        .mockResolvedValueOnce(storedInvoice())
        .mockResolvedValueOnce(saved)
        .mockRejectedValue(new NotFoundException('deleted by a rule'));
      rulesEvaluationService.main.mockResolvedValue({ isDeleted: true });

      const result = await handler.main(payload(), handlerMeta);

      expect(result.id).toBe(INVOICE_ID);
      expect(result.notes).toBe('saved before the rule ran');
    });
  });
});
