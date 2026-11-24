import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/delete/business-partner-portal-delete-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/delete/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { TOOLS_CUSTOM_FIELD_VALUE_STORE } from '@bridges/tools/custom-field/index.js';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type { BusinessPartnerPortalExtractionStepTwoLineTaxWrite } from './business-partner-portal-extraction-step-two-line-tax.types.js';
import type { BusinessPartnerPortalExtractionStepTwoReconciliation } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';

describe('BusinessPartnerPortalExtractionStepTwoWriterService', () => {
  const tx = { marker: 'WRITER_TX' };
  const HEADER = 'BusinessPartnerPortalPurchaseInvoiceHeader';
  const POSITION = 'BusinessPartnerPortalPurchaseInvoicePosition';
  let sequence: string[];
  const txMeta = { repositoryOptions: { transaction: tx } };
  const updateHeaderService = { main: vi.fn() };
  const updatePositionService = { main: vi.fn() };
  const updateBreakdownService = { main: vi.fn() };
  const deleteBreakdownService = { main: vi.fn() };
  const createPositionTaxService = { main: vi.fn() };
  const updatePositionTaxService = { main: vi.fn() };
  const deletePositionTaxService = { main: vi.fn() };
  const valueStore = { saveByKey: vi.fn() };
  const createTraceService = { main: vi.fn() };
  let service: BusinessPartnerPortalExtractionStepTwoWriterService;

  const entry = (code: string) => ({
    scope: Scope.HEADER,
    origin: Origin.FIXED,
    code,
    positionId: null,
    positionNumber: null,
    stepOneValue: 'old',
    stepTwoValue: 'new',
    discardedValues: [],
    outcome: 'REPLACED' as const,
    isDiscrepant: true,
  });

  const reconciliation = (
    overrides: Partial<BusinessPartnerPortalExtractionStepTwoReconciliation> = {},
  ): BusinessPartnerPortalExtractionStepTwoReconciliation => ({
    writes: {
      header: { fixed: { invoiceDate: '2026-10-02' }, custom: { agencyCode: 'BCN02' } },
      positions: [
        {
          positionId: 'pos-2',
          positionNumber: 2,
          fixed: { description: 'Hotel Barcelona' },
          custom: { locator: 'ABC123' },
        },
      ],
      taxBreakdowns: [],
    },
    snapshot: {
      header: { invoiceDate: '2026-10-02' },
      positions: [],
      extraFields: [],
    },
    entries: [entry('invoiceDate')],
    droppedLines: [{ positionNumber: 7, code: 'locator', value: 'ZZZ' }],
    breakdownEntries: [],
    droppedTaxBreakdowns: [],
    ...overrides,
  });

  const writeOf = (name: string) => (callArgs: unknown[]) => {
    void callArgs;
    sequence.push(name);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    updateHeaderService.main.mockImplementation(async (...args: unknown[]) =>
      writeOf('header')(args),
    );
    updatePositionService.main.mockImplementation(async (...args: unknown[]) =>
      writeOf('position')(args),
    );
    valueStore.saveByKey.mockImplementation(async (entityType: string) => {
      sequence.push(entityType === HEADER ? 'header custom' : 'position custom');
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoWriterService,
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateHeaderService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService,
          useValue: updatePositionService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
          useValue: updateBreakdownService,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService,
          useValue: deleteBreakdownService,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
          useValue: createPositionTaxService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
          useValue: updatePositionTaxService,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService,
          useValue: deletePositionTaxService,
        },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: valueStore },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoWriterService);
  });

  it('writes columns, custom values, then the trace, all on the transaction of the caller', async () => {
    await service.main('inv-1', reconciliation(), txMeta);

    expect(sequence).toEqual(['header', 'position', 'header custom', 'position custom', 'trace']);
  });

  it('writes the replaced header columns and the snapshot through the generated update service, on the transaction', async () => {
    const plan = reconciliation();

    await service.main('inv-1', plan, txMeta);

    const [payload, constraint, meta] = updateHeaderService.main.mock.calls[0]!;
    expect(payload).toEqual({
      id: 'inv-1',
      invoiceDate: '2026-10-02',
      extractedData: plan.snapshot,
    });
    expect(constraint).toBeUndefined();
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  it('writes the replaced columns of a position by its id', async () => {
    await service.main('inv-1', reconciliation(), txMeta);

    const [payload, , meta] = updatePositionService.main.mock.calls[0]!;
    expect(payload).toEqual({ id: 'pos-2', description: 'Hotel Barcelona' });
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  it('writes the custom values by key through the value store, header and per position, on the transaction', async () => {
    await service.main('inv-1', reconciliation(), txMeta);

    expect(valueStore.saveByKey).toHaveBeenCalledWith(
      HEADER,
      'inv-1',
      { agencyCode: 'BCN02' },
      {
        transaction: tx,
      },
    );
    expect(valueStore.saveByKey).toHaveBeenCalledWith(
      POSITION,
      'pos-2',
      { locator: 'ABC123' },
      {
        transaction: tx,
      },
    );
  });

  it('writes one FIELDS_READ trace with every entry and the dropped line answers, on the transaction', async () => {
    const plan = reconciliation();

    await service.main('inv-1', plan, txMeta);

    expect(createTraceService.main).toHaveBeenCalledTimes(1);
    const [payload, meta] = createTraceService.main.mock.calls[0]!;
    expect(payload).toMatchObject({
      purchaseInvoiceHeaderId: 'inv-1',
      eventType:
        BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_FIELDS_READ,
      accountId: null,
      detail: { fields: plan.entries, droppedLines: plan.droppedLines, review: null },
    });
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  describe('nothing replaced', () => {
    const nothing = reconciliation({
      writes: { header: { fixed: {}, custom: {} }, positions: [], taxBreakdowns: [] },
      entries: [{ ...entry('invoiceDate'), outcome: 'NOT_FOUND' as const, isDiscrepant: false }],
      droppedLines: [],
      breakdownEntries: [],
      droppedTaxBreakdowns: [],
    });

    it('writes no column and no custom value, and leaves the snapshot alone', async () => {
      await service.main('inv-1', nothing, txMeta);

      expect(updateHeaderService.main).not.toHaveBeenCalled();
      expect(updatePositionService.main).not.toHaveBeenCalled();
      expect(valueStore.saveByKey).not.toHaveBeenCalled();
    });

    it('still records the trace: the run happened and every field was read', async () => {
      await service.main('inv-1', nothing, txMeta);

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['trace']);
    });
  });

  describe('the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
    const lineTaxWrite = (
      overrides: Partial<BusinessPartnerPortalExtractionStepTwoLineTaxWrite> = {},
    ): BusinessPartnerPortalExtractionStepTwoLineTaxWrite => ({
      positionId: 'pos-5',
      positionNumber: 5,
      tax: null,
      columns: null,
      taxAmount: null,
      taxRowIds: [],
      ...overrides,
    });
    const record = (...lineTaxWrites: BusinessPartnerPortalExtractionStepTwoLineTaxWrite[]) => ({
      review: null,
      isSnapshotChanged: true,
      lineTaxWrites,
    });

    it('writes the converted amounts of a position through the generated update service, on the transaction', async () => {
      const columns = {
        unitPrice: 27.27,
        subtotal: 27.27,
        discountAmount: 0,
        discountPercent: 0,
        positionTotal: 27.27,
      };

      await service.main(
        'inv-1',
        reconciliation({
          writes: { header: { fixed: {}, custom: {} }, positions: [], taxBreakdowns: [] },
        }),
        txMeta,
        record(lineTaxWrite({ columns })),
      );

      const [payload, constraint, meta] = updatePositionService.main.mock.calls[0]!;
      expect(payload).toEqual({ id: 'pos-5', ...columns });
      expect(constraint).toBeUndefined();
      expect(meta.repositoryOptions.transaction).toBe(tx);
    });

    it('removes the tax rows of a line that must carry no tax', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(lineTaxWrite({ tax: { from: 10, to: null }, taxRowIds: ['pt-1'] })),
      );

      expect(deletePositionTaxService.main).toHaveBeenCalledWith('pt-1', undefined, txMeta);
      expect(updatePositionTaxService.main).not.toHaveBeenCalled();
      expect(createPositionTaxService.main).not.toHaveBeenCalled();
    });

    it('changes the percentage of the tax row and clears its taxId, so the tax validation matches it again', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(lineTaxWrite({ tax: { from: 10, to: 22 }, taxAmount: 22, taxRowIds: ['pt-1'] })),
      );

      expect(updatePositionTaxService.main).toHaveBeenCalledWith(
        { id: 'pt-1', percentage: 22, amount: 22, taxId: null },
        undefined,
        txMeta,
      );
    });

    it('creates the tax row of a line that had none', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(lineTaxWrite({ tax: { from: null, to: 22 }, taxAmount: 22 })),
      );

      expect(createPositionTaxService.main).toHaveBeenCalledWith(
        {
          id: expect.any(String),
          purchaseInvoicePositionId: 'pos-5',
          percentage: 22,
          amount: 22,
        },
        txMeta,
      );
    });

    // BR-BPP-SUPPLIER-DOCUMENT-042: a changed line amount leaves the tax row with a stale tax amount.
    it('updates the amount of the existing tax row when only the line amount changes, leaving its percentage and taxId alone', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(
          lineTaxWrite({
            columns: {
              unitPrice: 27.27,
              subtotal: 27.27,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 27.27,
            },
            taxAmount: 2.73,
            taxRowIds: ['pt-1'],
          }),
        ),
      );

      expect(updatePositionTaxService.main).toHaveBeenCalledWith(
        { id: 'pt-1', amount: 2.73 },
        undefined,
        txMeta,
      );
      expect(createPositionTaxService.main).not.toHaveBeenCalled();
    });

    it('writes no tax row amount when only the line amount changes and the position ends without a tax amount, even if a row exists', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(
          lineTaxWrite({
            columns: {
              unitPrice: 1,
              subtotal: 1,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 1,
            },
            taxAmount: null,
            taxRowIds: ['pt-1'],
          }),
        ),
      );

      expect(updatePositionTaxService.main).not.toHaveBeenCalled();
      expect(createPositionTaxService.main).not.toHaveBeenCalled();
    });

    it('writes no tax row when only the line amount changes and the position has a tax amount but no tax row', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(
          lineTaxWrite({
            columns: {
              unitPrice: 1,
              subtotal: 1,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 1,
            },
            taxAmount: 2.73,
            taxRowIds: [],
          }),
        ),
      );

      expect(updatePositionTaxService.main).not.toHaveBeenCalled();
      expect(createPositionTaxService.main).not.toHaveBeenCalled();
    });

    it('writes them after the reconciliation of the positions and before the trace', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        record(
          lineTaxWrite({
            columns: {
              unitPrice: 1,
              subtotal: 1,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 1,
            },
            tax: { from: 10, to: null },
            taxRowIds: ['pt-1'],
          }),
        ),
      );

      expect(sequence).toEqual([
        'header',
        'position',
        'position',
        'header custom',
        'position custom',
        'trace',
      ]);
    });

    it('writes nothing about taxes when no set was applied', async () => {
      await service.main('inv-1', reconciliation(), txMeta, record());

      expect(deletePositionTaxService.main).not.toHaveBeenCalled();
      expect(updatePositionTaxService.main).not.toHaveBeenCalled();
      expect(createPositionTaxService.main).not.toHaveBeenCalled();
    });
  });

  describe('tax breakdown rows', () => {
    const withBreakdown = () =>
      reconciliation({
        writes: {
          header: { fixed: {}, custom: {} },
          positions: [],
          taxBreakdowns: [{ breakdownId: 'brk-1', breakdownNumber: 1, fixed: { base: 169.87 } }],
        },
        breakdownEntries: [
          {
            breakdownId: 'brk-1',
            breakdownNumber: 1,
            code: 'base',
            stepOneValue: 200,
            stepTwoValue: 169.87,
            outcome: 'REPLACED',
            isDiscrepant: true,
          },
        ],
        droppedTaxBreakdowns: [{ breakdownNumber: 9, code: 'base', value: '1' }],
      });

    it('writes the replaced columns of a row by its id through the generated update service, on the transaction', async () => {
      await service.main('inv-1', withBreakdown(), txMeta);

      const [payload, constraint, meta] = updateBreakdownService.main.mock.calls[0]!;
      expect(payload).toEqual({ id: 'brk-1', base: 169.87 });
      expect(constraint).toBeUndefined();
      expect(meta.repositoryOptions.transaction).toBe(tx);
    });

    it('writes no row when none was replaced', async () => {
      await service.main('inv-1', reconciliation(), txMeta);

      expect(updateBreakdownService.main).not.toHaveBeenCalled();
    });

    it('puts the breakdown entries and the dropped rows in the trace', async () => {
      const plan = withBreakdown();

      await service.main('inv-1', plan, txMeta);

      expect(createTraceService.main.mock.calls[0]![0].detail).toMatchObject({
        taxBreakdowns: plan.breakdownEntries,
        droppedTaxBreakdowns: plan.droppedTaxBreakdowns,
      });
    });
  });

  describe('the tax breakdown rows the doubt review removed (BR-BPP-PURCHASE-INVOICE-HEADER-086)', () => {
    const removal = {
      breakdownId: 'brk-3',
      breakdownNumber: 3,
      evidence: 'Non Hotel Sup -626.80 -626.80',
      values: { percentage: null, base: '-626.80', amount: null },
    };
    const writeWithRemoval = (plan = reconciliation(), removals: (typeof removal)[] = [removal]) =>
      service.main('inv-1', plan, txMeta, {
        review: null,
        isSnapshotChanged: true,
        taxBreakdownRemovals: removals,
      });

    it('deletes each accepted row by its id through the generated service, on the transaction', async () => {
      await writeWithRemoval();

      expect(deleteBreakdownService.main).toHaveBeenCalledTimes(1);
      const [id, constraint, meta] = deleteBreakdownService.main.mock.calls[0]!;
      expect(id).toBe('brk-3');
      expect(constraint).toBeUndefined();
      expect(meta.repositoryOptions.transaction).toBe(tx);
    });

    it('deletes after the other row writes and before the trace, so the trace only describes what was kept', async () => {
      deleteBreakdownService.main.mockImplementation(async () => {
        sequence.push('delete breakdown');
      });
      updateBreakdownService.main.mockImplementation(async () => {
        sequence.push('update breakdown');
      });
      const plan = reconciliation({
        writes: {
          header: { fixed: {}, custom: {} },
          positions: [],
          taxBreakdowns: [{ breakdownId: 'brk-1', breakdownNumber: 1, fixed: { base: 1 } }],
        },
      });

      await writeWithRemoval(plan);

      expect(sequence.indexOf('update breakdown')).toBeLessThan(
        sequence.indexOf('delete breakdown'),
      );
      expect(sequence.indexOf('delete breakdown')).toBeLessThan(sequence.indexOf('trace'));
    });

    it('does not update a row it deletes', async () => {
      const plan = reconciliation({
        writes: {
          header: { fixed: {}, custom: {} },
          positions: [],
          taxBreakdowns: [
            { breakdownId: 'brk-3', breakdownNumber: 3, fixed: { base: 0 } },
            { breakdownId: 'brk-1', breakdownNumber: 1, fixed: { base: 1 } },
          ],
        },
      });

      await writeWithRemoval(plan);

      expect(updateBreakdownService.main).toHaveBeenCalledTimes(1);
      expect(updateBreakdownService.main.mock.calls[0]![0]).toEqual({ id: 'brk-1', base: 1 });
    });

    it('records the removed rows in the trace', async () => {
      await writeWithRemoval();

      expect(createTraceService.main.mock.calls[0]![0].detail).toMatchObject({
        removedTaxBreakdowns: [removal],
      });
    });

    it('deletes nothing when no row was accepted', async () => {
      await service.main('inv-1', reconciliation(), txMeta);

      expect(deleteBreakdownService.main).not.toHaveBeenCalled();
      expect(createTraceService.main.mock.calls[0]![0].detail).toMatchObject({
        removedTaxBreakdowns: [],
      });
    });
  });

  describe('the record of the step 2 call', () => {
    const REVIEW = {
      actions: [],
      reconciled: false,
      humanReviewReason: 'Missing the advance',
      reasonAnswers: [],
      lineTaxCorrections: [],
      removedTaxBreakdowns: [],
      rejected: [],
    };
    const nothing = () =>
      reconciliation({
        writes: { header: { fixed: {}, custom: {} }, positions: [], taxBreakdowns: [] },
        entries: [{ ...entry('invoiceDate'), outcome: 'NOT_FOUND' as const, isDiscrepant: false }],
        droppedLines: [],
        breakdownEntries: [],
        droppedTaxBreakdowns: [],
      });

    it('writes the snapshot even when no value was replaced, once the model was called: it holds the reading and the review', async () => {
      const plan = nothing();

      await service.main('inv-1', plan, txMeta, { review: REVIEW, isSnapshotChanged: true });

      expect(updateHeaderService.main).toHaveBeenCalledTimes(1);
      expect(updateHeaderService.main.mock.calls[0]![0]).toEqual({
        id: 'inv-1',
        extractedData: plan.snapshot,
      });
    });

    it('does not write the snapshot when the model was not called and nothing was replaced', async () => {
      await service.main('inv-1', nothing(), txMeta, { review: null, isSnapshotChanged: false });

      expect(updateHeaderService.main).not.toHaveBeenCalled();
    });

    it('puts the review, with the actions whose operation was rejected, in the trace: it is the history', async () => {
      await service.main('inv-1', nothing(), txMeta, { review: REVIEW, isSnapshotChanged: true });

      expect(createTraceService.main.mock.calls[0]![0].detail.review).toEqual(REVIEW);
    });
  });

  it('writes the snapshot only when a value was replaced, and never without a snapshot', async () => {
    await service.main(
      'inv-1',
      reconciliation({
        snapshot: null,
        writes: {
          header: { fixed: { subtotal: 5 }, custom: {} },
          positions: [],
          taxBreakdowns: [],
        },
      }),
      txMeta,
    );

    expect(updateHeaderService.main.mock.calls[0]![0]).toEqual({ id: 'inv-1', subtotal: 5 });
  });

  describe('a custom value the value store rejects', () => {
    it.each([
      [
        'a 400 (a missing required value, a wrong type)',
        new BadRequestException('required missing'),
      ],
      ['a 404 (an unknown or unassociated key)', new NotFoundException('unknown key')],
    ])('is reported as rejected, with the reason, for %s', async (_label, rejection) => {
      valueStore.saveByKey.mockRejectedValue(rejection);

      const error = await service
        .main('inv-1', reconciliation(), txMeta)
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError);
      expect((error as Error).message).toContain(rejection.message);
      expect((error as { cause?: unknown }).cause).toBe(rejection);
    });

    it('hands the rejection to the transaction of the caller, with no FIELDS_READ trace written, so nothing claims what was not written', async () => {
      valueStore.saveByKey.mockRejectedValue(new BadRequestException('required missing'));

      await expect(service.main('inv-1', reconciliation(), txMeta)).rejects.toBeInstanceOf(
        BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError,
      );

      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('is the same when the rejected value is the one of a position', async () => {
      valueStore.saveByKey.mockImplementation(async (entityType: string) => {
        if (entityType === POSITION) throw new BadRequestException('wrong type');
      });

      await expect(service.main('inv-1', reconciliation(), txMeta)).rejects.toBeInstanceOf(
        BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError,
      );
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['a 500', new InternalServerErrorException('boom')],
      ['a plain error such as a database or network failure', new Error('connection reset')],
    ])('lets %s through untouched: it stays retriable', async (_label, failure) => {
      valueStore.saveByKey.mockRejectedValue(failure);

      await expect(service.main('inv-1', reconciliation(), txMeta)).rejects.toBe(failure);
    });
  });

  it('does not swallow a failure of the column writes', async () => {
    updateHeaderService.main.mockRejectedValue(new Error('update failed'));

    await expect(service.main('inv-1', reconciliation(), txMeta)).rejects.toThrow('update failed');
    expect(valueStore.saveByKey).not.toHaveBeenCalled();
  });
});
