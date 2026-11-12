import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { TOOLS_CUSTOM_FIELD_VALUE_STORE } from '@bridges/tools/custom-field/index.js';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type { BusinessPartnerPortalExtractionStepTwoReconciliation } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type { BusinessPartnerPortalExtractionStepTwoRun } from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';

describe('BusinessPartnerPortalExtractionStepTwoWriterService', () => {
  const tx = { marker: 'WRITER_TX' };
  const HEADER = 'BusinessPartnerPortalPurchaseInvoiceHeader';
  const POSITION = 'BusinessPartnerPortalPurchaseInvoicePosition';
  let sequence: string[];
  const txMeta = { repositoryOptions: { transaction: tx } };
  const updateHeaderService = { main: vi.fn() };
  const updatePositionService = { main: vi.fn() };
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
    },
    snapshot: {
      header: { invoiceDate: '2026-10-02' },
      positions: [],
      extraFields: [],
    },
    entries: [entry('invoiceDate')],
    droppedLines: [{ positionNumber: 7, code: 'locator', value: 'ZZZ' }],
    ...overrides,
  });

  const run = (
    overrides: Partial<BusinessPartnerPortalExtractionStepTwoRun> = {},
  ): BusinessPartnerPortalExtractionStepTwoRun => ({
    reader: { model: 'claude-fictitious-model', promptVersion: 'step-two-2' },
    hasRequestedFields: true,
    reconciled: null,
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
    await service.main('inv-1', reconciliation(), txMeta, run());

    expect(sequence).toEqual(['header', 'position', 'header custom', 'position custom', 'trace']);
  });

  it('writes the replaced header columns and the snapshot through the generated update service, on the transaction', async () => {
    const plan = reconciliation();

    await service.main('inv-1', plan, txMeta, run());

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
    await service.main('inv-1', reconciliation(), txMeta, run());

    const [payload, , meta] = updatePositionService.main.mock.calls[0]!;
    expect(payload).toEqual({ id: 'pos-2', description: 'Hotel Barcelona' });
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  it('writes the custom values by key through the value store, header and per position, on the transaction', async () => {
    await service.main('inv-1', reconciliation(), txMeta, run());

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

    await service.main('inv-1', plan, txMeta, run());

    expect(createTraceService.main).toHaveBeenCalledTimes(1);
    const [payload, meta] = createTraceService.main.mock.calls[0]!;
    expect(payload).toMatchObject({
      purchaseInvoiceHeaderId: 'inv-1',
      eventType:
        BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_FIELDS_READ,
      accountId: null,
      detail: {
        model: 'claude-fictitious-model',
        promptVersion: 'step-two-2',
        fields: plan.entries,
        droppedLines: plan.droppedLines,
      },
    });
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  describe('nothing replaced', () => {
    const nothing = reconciliation({
      writes: { header: { fixed: {}, custom: {} }, positions: [] },
      entries: [{ ...entry('invoiceDate'), outcome: 'NOT_FOUND' as const, isDiscrepant: false }],
      droppedLines: [],
    });

    it('writes no position column and no custom value, but still the snapshot: it carries the step 2 record', async () => {
      await service.main('inv-1', nothing, txMeta, run());

      expect(updateHeaderService.main).toHaveBeenCalledTimes(1);
      expect(updateHeaderService.main.mock.calls[0]![0]).toEqual({
        id: 'inv-1',
        extractedData: nothing.snapshot,
      });
      expect(updatePositionService.main).not.toHaveBeenCalled();
      expect(valueStore.saveByKey).not.toHaveBeenCalled();
    });

    it('still records the trace: the run happened and every field was read', async () => {
      await service.main('inv-1', nothing, txMeta, run());

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['header', 'trace']);
    });
  });

  it('never writes a snapshot an invoice does not have', async () => {
    await service.main(
      'inv-1',
      reconciliation({
        snapshot: null,
        writes: { header: { fixed: { subtotal: 5 }, custom: {} }, positions: [] },
      }),
      txMeta,
      run(),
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
        .main('inv-1', reconciliation(), txMeta, run())
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError);
      expect((error as Error).message).toContain(rejection.message);
      expect((error as { cause?: unknown }).cause).toBe(rejection);
    });

    it('hands the rejection to the transaction of the caller, with no FIELDS_READ trace written, so nothing claims what was not written', async () => {
      valueStore.saveByKey.mockRejectedValue(new BadRequestException('required missing'));

      await expect(service.main('inv-1', reconciliation(), txMeta, run())).rejects.toBeInstanceOf(
        BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError,
      );

      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('is the same when the rejected value is the one of a position', async () => {
      valueStore.saveByKey.mockImplementation(async (entityType: string) => {
        if (entityType === POSITION) throw new BadRequestException('wrong type');
      });

      await expect(service.main('inv-1', reconciliation(), txMeta, run())).rejects.toBeInstanceOf(
        BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError,
      );
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['a 500', new InternalServerErrorException('boom')],
      ['a plain error such as a database or network failure', new Error('connection reset')],
    ])('lets %s through untouched: it stays retriable', async (_label, failure) => {
      valueStore.saveByKey.mockRejectedValue(failure);

      await expect(service.main('inv-1', reconciliation(), txMeta, run())).rejects.toBe(failure);
    });
  });

  describe('the run', () => {
    it('writes no FIELDS_READ trace when no field was requested (a run that only reconciled)', async () => {
      await service.main('inv-1', reconciliation(), txMeta, run({ hasRequestedFields: false }));

      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('writes one RECONCILED trace with the model, the prompt version and every action with its outcome, on the transaction', async () => {
      const reconciled = {
        reconciled: false,
        humanReviewReason: 'The printed tax summary is incomplete',
        values: { totalAmount: 235.54 },
        actions: [
          {
            field: 'totalAmount',
            kind: 'correct' as const,
            from: 1535.54,
            to: 235.54,
            operation: { operands: [1535.54, 1300], operator: 'subtract' as const, result: 235.54 },
            evidence: ['Advance D24/26 1300.00'],
            explanation: 'Advance already invoiced',
            outcome: 'APPLIED' as const,
          },
          {
            field: 'taxAmount',
            kind: 'correct' as const,
            from: 40.15,
            to: 35.67,
            operation: null,
            evidence: [],
            explanation: 'Commission tax',
            outcome: 'INVALID_ARITHMETIC' as const,
          },
        ],
      };

      await service.main('inv-1', reconciliation(), txMeta, run({ reconciled }));

      const traces = createTraceService.main.mock.calls.map(([payload]) => payload);
      expect(traces.map((trace) => trace.eventType)).toEqual([
        BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_FIELDS_READ,
        BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_RECONCILED,
      ]);
      expect(traces[1]).toMatchObject({
        purchaseInvoiceHeaderId: 'inv-1',
        accountId: null,
        detail: {
          model: 'claude-fictitious-model',
          promptVersion: 'step-two-2',
          reconciled: false,
          humanReviewReason: 'The printed tax summary is incomplete',
          values: { totalAmount: 235.54 },
          actions: reconciled.actions,
        },
      });
      expect(createTraceService.main.mock.calls[1]![1].repositoryOptions.transaction).toBe(tx);
    });

    it('writes no RECONCILED trace for a run that did not reconcile', async () => {
      await service.main('inv-1', reconciliation(), txMeta, run());

      const types = createTraceService.main.mock.calls.map(([payload]) => payload.eventType);
      expect(types).not.toContain(
        BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_RECONCILED,
      );
    });

    it('writes the RECONCILED trace last, after the values, so it only describes what was kept', async () => {
      await service.main(
        'inv-1',
        reconciliation(),
        txMeta,
        run({
          reconciled: { reconciled: true, humanReviewReason: null, values: {}, actions: [] },
        }),
      );

      expect(sequence).toEqual([
        'header',
        'position',
        'header custom',
        'position custom',
        'trace',
        'trace',
      ]);
    });

    it('writes no trace at all when a custom value is rejected', async () => {
      valueStore.saveByKey.mockRejectedValue(new BadRequestException('required missing'));

      await expect(
        service.main(
          'inv-1',
          reconciliation(),
          txMeta,
          run({
            reconciled: { reconciled: true, humanReviewReason: null, values: {}, actions: [] },
          }),
        ),
      ).rejects.toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError);

      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  it('does not swallow a failure of the column writes', async () => {
    updateHeaderService.main.mockRejectedValue(new Error('update failed'));

    await expect(service.main('inv-1', reconciliation(), txMeta, run())).rejects.toThrow(
      'update failed',
    );
    expect(valueStore.saveByKey).not.toHaveBeenCalled();
  });
});
