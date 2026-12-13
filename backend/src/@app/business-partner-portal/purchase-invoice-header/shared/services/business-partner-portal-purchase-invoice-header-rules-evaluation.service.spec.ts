import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService } from '@app/business-partner-portal/purchase-invoice-trace/shared/index.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_RULES_ENGINE_EVALUATOR } from '@bridges/automation/rules-engine/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService } from './business-partner-portal-purchase-invoice-header-hold-release-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService } from './business-partner-portal-purchase-invoice-header-pdf-forwarder.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from './business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService', () => {
  const INVOICE_ID = 'invoice-1';
  const tx = { marker: 'EVALUATION_TX' };
  const extracted = { code: 'EXTRACTED', category: { code: 'ENTRY' } };
  const inReview = { code: 'IN_REVIEW', category: { code: 'REVIEW' } };

  let sequence: string[];
  const db = { transaction: vi.fn() };
  const findInvoiceService = { main: vi.fn() };
  const evaluator = { evaluate: vi.fn() };
  const recorder = { main: vi.fn() };
  const stateEnteredService = { main: vi.fn() };
  const holdReleaseProducer = { schedule: vi.fn() };
  const pdfForwarder = { main: vi.fn() };
  const supplierDocumentDelete = { deleteStoredFile: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService;

  const action = (
    actionTypeCode: string,
    status: 'succeeded' | 'failed' | 'excluded' = 'succeeded',
  ): Record<string, unknown> => ({
    actionId: `a-${actionTypeCode}`,
    actionTypeCode,
    sort: 1,
    parameters: {},
    status,
  });
  const resultOf = (...actions: Record<string, unknown>[]) => ({
    entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
    itemId: INVOICE_ID,
    rules: [
      { ruleId: 'r-1', ruleName: 'rule', priority: 10, isMatched: true, conditions: [], actions },
    ],
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    findInvoiceService.main.mockResolvedValue({
      id: INVOICE_ID,
      stateId: 'state-extracted',
      state: extracted,
    });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });
    evaluator.evaluate.mockImplementation(async () => {
      sequence.push('evaluate');
      return resultOf();
    });
    recorder.main.mockImplementation(async () => {
      sequence.push('record');
    });
    stateEnteredService.main.mockImplementation(async () => {
      sequence.push('stateEntered');
    });
    holdReleaseProducer.schedule.mockImplementation(async () => {
      sequence.push('scheduleRelease');
    });
    pdfForwarder.main.mockImplementation(async () => {
      sequence.push('forwardPdf');
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: AUTOMATION_RULES_ENGINE_EVALUATOR, useValue: evaluator },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService,
          useValue: recorder,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
          useValue: stateEnteredService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService,
          useValue: holdReleaseProducer,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService,
          useValue: pdfForwarder,
        },
        {
          provide: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
          useValue: supplierDocumentDelete,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService);
  });

  it('evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)', async () => {
    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await service.main({ invoiceId: INVOICE_ID, handlerMeta: handlerMeta as any });

    expect(sequence).toEqual(['begin', 'evaluate', 'record', 'commit']);
    expect(evaluator.evaluate).toHaveBeenCalledTimes(1);
    const [entityType, item, options] = evaluator.evaluate.mock.calls[0];
    expect(entityType).toBe(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE);
    expect(item).toMatchObject({ id: INVOICE_ID, stateId: 'state-extracted' });
    expect(options).toEqual({ auditing: null, transaction: tx });

    const recorderMeta = recorder.main.mock.calls[0][2];
    expect(recorderMeta.repositoryOptions).toEqual({ auditing: null, transaction: tx });
  });

  it('hands the evaluation result itself to the recorder', async () => {
    const result = resultOf(action('APPROVE'));
    evaluator.evaluate.mockResolvedValue(result);

    await service.main({ invoiceId: INVOICE_ID });

    expect(recorder.main.mock.calls[0][0]).toBe(result);
  });

  it('records the account of the handler meta, and null when the system acted', async () => {
    await service.main({
      invoiceId: INVOICE_ID,
      handlerMeta: { currentAccount: { id: 'account-1' } } as any,
    });
    await service.main({ invoiceId: INVOICE_ID });

    expect(recorder.main.mock.calls[0][1]).toBe('account-1');
    expect(recorder.main.mock.calls[1][1]).toBeNull();
  });

  describe('files of a document deleted with its invoice', () => {
    const deleted = { supplierDocumentId: 'doc-1', file: { filename: 'a.pdf' } };
    const deleteAction = (status: 'succeeded' | 'failed' = 'succeeded') => ({
      ...action('DELETE', status),
      output: { deletedInvoiceId: INVOICE_ID, deletedSupplierDocument: deleted },
    });

    it('deletes the file only after the transaction committed', async () => {
      evaluator.evaluate.mockResolvedValue(resultOf(deleteAction()));
      supplierDocumentDelete.deleteStoredFile.mockImplementation(async () => {
        sequence.push('file');
      });

      await service.main({ invoiceId: INVOICE_ID });

      expect(supplierDocumentDelete.deleteStoredFile).toHaveBeenCalledWith(deleted);
      expect(sequence.indexOf('file')).toBeGreaterThan(sequence.indexOf('commit'));
    });

    it('deletes nothing when the DELETE failed', async () => {
      evaluator.evaluate.mockResolvedValue(resultOf(deleteAction('failed')));

      await service.main({ invoiceId: INVOICE_ID });

      expect(supplierDocumentDelete.deleteStoredFile).not.toHaveBeenCalled();
    });

    it('deletes nothing when the transaction rolls back after the DELETE succeeded', async () => {
      evaluator.evaluate.mockResolvedValue(resultOf(deleteAction()));
      // The callback runs (the DELETE succeeded inside it) and the transaction then fails.
      db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
        await callback(tx);
        throw new Error('rollback');
      });

      await expect(service.main({ invoiceId: INVOICE_ID })).rejects.toThrow('rollback');

      expect(evaluator.evaluate).toHaveBeenCalledTimes(1);
      expect(supplierDocumentDelete.deleteStoredFile).not.toHaveBeenCalled();
    });

    it('touches no storage when the DELETE carried no document', async () => {
      evaluator.evaluate.mockResolvedValue(
        resultOf({ ...action('DELETE'), output: { deletedInvoiceId: INVOICE_ID } }),
      );

      await service.main({ invoiceId: INVOICE_ID });

      expect(supplierDocumentDelete.deleteStoredFile).not.toHaveBeenCalled();
    });
  });

  it('writes no trace for an invoice a DELETE removed, whatever else ran on it', async () => {
    evaluator.evaluate.mockResolvedValue(resultOf(action('HOLD'), action('DELETE')));

    await service.main({ invoiceId: INVOICE_ID });

    expect(recorder.main).not.toHaveBeenCalled();
  });

  it('still records the trace when the DELETE failed', async () => {
    const result = resultOf(action('HOLD'), action('DELETE', 'failed'));
    evaluator.evaluate.mockResolvedValue(result);

    await service.main({ invoiceId: INVOICE_ID });

    expect(recorder.main).toHaveBeenCalledTimes(1);
    expect(recorder.main.mock.calls[0][0]).toBe(result);
  });

  it('reports a succeeded DELETE and ignores a failed one', async () => {
    evaluator.evaluate.mockResolvedValue(resultOf(action('DELETE')));
    expect(await service.main({ invoiceId: INVOICE_ID })).toMatchObject({ isDeleted: true });

    evaluator.evaluate.mockResolvedValue(resultOf(action('DELETE', 'failed')));
    expect(await service.main({ invoiceId: INVOICE_ID })).toMatchObject({ isDeleted: false });
  });

  it('does not report the association: only the identification evaluation does', async () => {
    evaluator.evaluate.mockResolvedValue(resultOf(action('ASSOCIATE_TO_SUPPLIER')));

    expect(await service.main({ invoiceId: INVOICE_ID })).not.toHaveProperty(
      'isSupplierAssociated',
    );
  });

  describe('identifySupplier()', () => {
    it('evaluates the identification entity type and records the trace inside ONE transaction, with the same transaction options', async () => {
      const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

      await service.identifySupplier({ invoiceId: INVOICE_ID, handlerMeta: handlerMeta as any });

      expect(sequence).toEqual(['begin', 'evaluate', 'record', 'commit']);
      expect(evaluator.evaluate).toHaveBeenCalledTimes(1);
      const [entityType, item, options] = evaluator.evaluate.mock.calls[0];
      expect(entityType).toBe(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
      );
      expect(item).toMatchObject({ id: INVOICE_ID, stateId: 'state-extracted' });
      expect(options).toEqual({ auditing: null, transaction: tx });
      expect(recorder.main.mock.calls[0][2].repositoryOptions).toEqual({
        auditing: null,
        transaction: tx,
      });
    });

    it('hands the result to the recorder with the account of the handler meta, null when the system acted', async () => {
      const result = resultOf(action('ASSOCIATE_TO_SUPPLIER'));
      evaluator.evaluate.mockResolvedValue(result);

      await service.identifySupplier({
        invoiceId: INVOICE_ID,
        handlerMeta: { currentAccount: { id: 'account-1' } } as any,
      });
      await service.identifySupplier({ invoiceId: INVOICE_ID });

      expect(recorder.main.mock.calls[0][0]).toBe(result);
      expect(recorder.main.mock.calls[0][1]).toBe('account-1');
      expect(recorder.main.mock.calls[1][1]).toBeNull();
    });

    it('reports isSupplierAssociated only for a succeeded ASSOCIATE_TO_SUPPLIER', async () => {
      evaluator.evaluate.mockResolvedValue(resultOf(action('ASSOCIATE_TO_SUPPLIER')));
      expect(await service.identifySupplier({ invoiceId: INVOICE_ID })).toMatchObject({
        isSupplierAssociated: true,
      });

      evaluator.evaluate.mockResolvedValue(resultOf(action('ASSOCIATE_TO_SUPPLIER', 'failed')));
      expect(await service.identifySupplier({ invoiceId: INVOICE_ID })).toMatchObject({
        isSupplierAssociated: false,
      });

      evaluator.evaluate.mockResolvedValue(resultOf());
      expect(await service.identifySupplier({ invoiceId: INVOICE_ID })).toMatchObject({
        isSupplierAssociated: false,
      });
    });

    it('returns the evaluation result', async () => {
      const result = resultOf(action('ASSOCIATE_TO_SUPPLIER'));
      evaluator.evaluate.mockResolvedValue(result);

      expect((await service.identifySupplier({ invoiceId: INVOICE_ID })).result).toBe(result);
    });

    it('runs no post-commit effect, whatever the result holds: no state notice, hold release, PDF forward, file deletion nor second read', async () => {
      findInvoiceService.main
        .mockResolvedValueOnce({ id: INVOICE_ID, stateId: 'state-extracted', state: extracted })
        .mockResolvedValueOnce({ id: INVOICE_ID, stateId: 'state-held', state: inReview });
      evaluator.evaluate.mockResolvedValue(
        resultOf(
          { ...action('HOLD'), output: { days: 3 } },
          { ...action('FORWARD_PDF'), output: { recipients: ['a@x.test'] } },
          {
            ...action('DELETE'),
            output: { deletedSupplierDocument: { supplierDocumentId: 'doc-1' } },
          },
        ),
      );

      await service.identifySupplier({ invoiceId: INVOICE_ID });

      expect(findInvoiceService.main).toHaveBeenCalledTimes(1);
      expect(stateEnteredService.main).not.toHaveBeenCalled();
      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
      expect(pdfForwarder.main).not.toHaveBeenCalled();
      expect(supplierDocumentDelete.deleteStoredFile).not.toHaveBeenCalled();
    });

    it('commits nothing when recording the trace fails', async () => {
      recorder.main.mockRejectedValue(new Error('trace failed'));

      await expect(service.identifySupplier({ invoiceId: INVOICE_ID })).rejects.toThrow(
        'trace failed',
      );

      expect(sequence).not.toContain('commit');
    });
  });

  it('after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)', async () => {
    findInvoiceService.main
      .mockResolvedValueOnce({ id: INVOICE_ID, stateId: 'state-extracted', state: extracted })
      .mockResolvedValueOnce({
        id: INVOICE_ID,
        stateId: 'state-review',
        invoiceNumber: 'PINV-1',
        state: inReview,
      });
    evaluator.evaluate.mockImplementation(async () => {
      sequence.push('evaluate');
      return resultOf(action('MOVE_TO_STATE'));
    });

    await service.main({ invoiceId: INVOICE_ID });

    expect(sequence).toEqual(['begin', 'evaluate', 'record', 'commit', 'stateEntered']);
    expect(stateEnteredService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: INVOICE_ID, invoiceNumber: 'PINV-1' }),
      { code: 'IN_REVIEW', categoryCode: 'REVIEW' },
    );
  });

  it('runs no state-entered effect when the state did not change', async () => {
    await service.main({ invoiceId: INVOICE_ID });

    expect(stateEnteredService.main).not.toHaveBeenCalled();
  });

  it('runs no state-entered effect and does not re-read the invoice when a DELETE succeeded', async () => {
    evaluator.evaluate.mockResolvedValue(resultOf(action('DELETE')));

    await service.main({ invoiceId: INVOICE_ID });

    expect(findInvoiceService.main).toHaveBeenCalledTimes(1);
    expect(stateEnteredService.main).not.toHaveBeenCalled();
  });

  it('runs no state-entered effect when the evaluation fails: nothing committed', async () => {
    evaluator.evaluate.mockRejectedValue(new Error('engine failed'));

    await expect(service.main({ invoiceId: INVOICE_ID })).rejects.toThrow('engine failed');

    expect(recorder.main).not.toHaveBeenCalled();
    expect(stateEnteredService.main).not.toHaveBeenCalled();
  });

  it('runs no state-entered effect when recording the trace fails: the transaction rolled back', async () => {
    recorder.main.mockRejectedValue(new Error('trace failed'));

    await expect(service.main({ invoiceId: INVOICE_ID })).rejects.toThrow('trace failed');

    expect(stateEnteredService.main).not.toHaveBeenCalled();
  });

  describe('FORWARD_PDF', () => {
    const forwardAction = (recipients: string[], status: 'succeeded' | 'failed' = 'succeeded') => ({
      ...action('FORWARD_PDF', status),
      parameters: { recipients },
      output: { recipients },
    });
    const evaluatesTo = (...actions: Record<string, unknown>[]) =>
      evaluator.evaluate.mockImplementation(async () => {
        sequence.push('evaluate');
        return resultOf(...actions);
      });

    it('forwards the PDF AFTER the commit, to the recipients the action reported', async () => {
      evaluatesTo(forwardAction(['a@x.test', 'b@x.test']));

      await service.main({ invoiceId: INVOICE_ID });

      expect(sequence).toEqual(['begin', 'evaluate', 'record', 'commit', 'forwardPdf']);
      expect(pdfForwarder.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        recipients: ['a@x.test', 'b@x.test'],
        subject: null,
        body: null,
        accountId: null,
      });
    });

    it('passes the subject and body of each action to the forwarder, per action', async () => {
      evaluatesTo(
        {
          ...forwardAction(['a@x.test']),
          output: { recipients: ['a@x.test'], subject: 'S1', body: 'B1' },
        },
        {
          ...forwardAction(['b@x.test']),
          output: { recipients: ['b@x.test'], subject: null, body: null },
        },
      );

      await service.main({ invoiceId: INVOICE_ID });

      expect(
        pdfForwarder.main.mock.calls.map(([input]) => [
          input.recipients,
          input.subject,
          input.body,
        ]),
      ).toEqual([
        [['a@x.test'], 'S1', 'B1'],
        [['b@x.test'], null, null],
      ]);
    });

    it('passes the account of the handler meta to the forwarder, null when the system acted', async () => {
      evaluatesTo(forwardAction(['a@x.test']));

      await service.main({
        invoiceId: INVOICE_ID,
        handlerMeta: { currentAccount: { id: 'account-1' } } as any,
      });
      await service.main({ invoiceId: INVOICE_ID });

      expect(pdfForwarder.main.mock.calls[0][0].accountId).toBe('account-1');
      expect(pdfForwarder.main.mock.calls[1][0].accountId).toBeNull();
    });

    it('forwards once per succeeded action, each to its own mailboxes', async () => {
      evaluatesTo(forwardAction(['a@x.test']), forwardAction(['b@x.test']));

      await service.main({ invoiceId: INVOICE_ID });

      expect(pdfForwarder.main.mock.calls.map(([input]) => input.recipients)).toEqual([
        ['a@x.test'],
        ['b@x.test'],
      ]);
    });

    it('forwards again on every evaluation of the same invoice', async () => {
      evaluatesTo(forwardAction(['a@x.test']));

      await service.main({ invoiceId: INVOICE_ID });
      await service.main({ invoiceId: INVOICE_ID });

      expect(pdfForwarder.main).toHaveBeenCalledTimes(2);
    });

    it('forwards nothing when the action failed', async () => {
      evaluatesTo(forwardAction(['a@x.test'], 'failed'));

      await service.main({ invoiceId: INVOICE_ID });

      expect(pdfForwarder.main).not.toHaveBeenCalled();
    });

    it('forwards nothing when the evaluation transaction rolled back', async () => {
      evaluatesTo(forwardAction(['a@x.test']));
      recorder.main.mockRejectedValue(new Error('trace failed'));

      await expect(service.main({ invoiceId: INVOICE_ID })).rejects.toThrow('trace failed');

      expect(pdfForwarder.main).not.toHaveBeenCalled();
    });

    it('forwards nothing when a DELETE removed the invoice in the same evaluation', async () => {
      evaluatesTo(forwardAction(['a@x.test']), action('DELETE'));

      await service.main({ invoiceId: INVOICE_ID });

      expect(pdfForwarder.main).not.toHaveBeenCalled();
    });
  });

  describe('HOLD', () => {
    const heldState = { code: 'BLOCKED', category: { code: 'WAITING' } };
    const holdAction = (days: unknown, status: 'succeeded' | 'failed' = 'succeeded') => ({
      ...action('HOLD', status),
      parameters: { days },
      output: { days },
    });
    const invoiceNow = (stateId: string, state: unknown) => ({
      id: INVOICE_ID,
      stateId,
      invoiceNumber: 'PINV-1',
      state,
    });
    const evaluatesTo = (...actions: Record<string, unknown>[]) =>
      evaluator.evaluate.mockImplementation(async () => {
        sequence.push('evaluate');
        return resultOf(...actions);
      });

    beforeEach(() => {
      findInvoiceService.main
        .mockResolvedValueOnce(invoiceNow('state-extracted', extracted))
        .mockResolvedValueOnce(invoiceNow('state-held', heldState));
    });

    it('schedules the release AFTER the commit, with the days of the HOLD action', async () => {
      evaluatesTo(holdAction(3));

      await service.main({ invoiceId: INVOICE_ID });

      expect(sequence).toEqual([
        'begin',
        'evaluate',
        'record',
        'commit',
        'stateEntered',
        'scheduleRelease',
      ]);
      expect(holdReleaseProducer.schedule).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        days: 3,
        heldAt: expect.any(Date),
      });
    });

    it('forwards the PDF only after the state notice and the release scheduling, so a failing mail cannot skip them', async () => {
      evaluatesTo(holdAction(3), {
        ...action('FORWARD_PDF', 'succeeded'),
        parameters: { recipients: ['a@x.test'] },
        output: { recipients: ['a@x.test'] },
      });

      await service.main({ invoiceId: INVOICE_ID });

      expect(sequence).toEqual([
        'begin',
        'evaluate',
        'record',
        'commit',
        'stateEntered',
        'scheduleRelease',
        'forwardPdf',
      ]);
    });

    it('schedules with the days of the HOLD that moved the invoice when a later HOLD found it already BLOCKED', async () => {
      evaluatesTo(holdAction(5), {
        ...action('HOLD', 'succeeded'),
        parameters: { days: 10 },
        output: { isUnchanged: true },
      });

      await service.main({ invoiceId: INVOICE_ID });

      expect(holdReleaseProducer.schedule).toHaveBeenCalledWith(
        expect.objectContaining({ invoiceId: INVOICE_ID, days: 5 }),
      );
    });

    it('schedules nothing when the HOLD action failed', async () => {
      evaluatesTo(holdAction(3, 'failed'));

      await service.main({ invoiceId: INVOICE_ID });

      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
    });

    it('schedules nothing when a later action moved the invoice out of BLOCKED', async () => {
      findInvoiceService.main.mockReset();
      findInvoiceService.main
        .mockResolvedValueOnce(invoiceNow('state-extracted', extracted))
        .mockResolvedValueOnce(invoiceNow('state-approved', { code: 'APPROVED', category: {} }));
      evaluatesTo(holdAction(3));

      await service.main({ invoiceId: INVOICE_ID });

      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
    });

    it('schedules nothing when the invoice was already BLOCKED before the evaluation', async () => {
      findInvoiceService.main.mockReset();
      findInvoiceService.main
        .mockResolvedValueOnce(invoiceNow('state-held', heldState))
        .mockResolvedValueOnce(invoiceNow('state-held', heldState));
      evaluatesTo(holdAction(3));

      await service.main({ invoiceId: INVOICE_ID });

      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
    });

    it('schedules nothing when the evaluation rolled back', async () => {
      evaluator.evaluate.mockRejectedValue(new Error('engine failed'));

      await expect(service.main({ invoiceId: INVOICE_ID })).rejects.toThrow('engine failed');

      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
    });
  });

  describe('an excluded action', () => {
    const excludedError = {
      code: 'ACTION_EXCLUDED',
      message: 'Action "APPROVE" is excluded by "HOLD" of rule "rule" (r-1)',
    };
    const evaluatesTo = (...actions: Record<string, unknown>[]) =>
      evaluator.evaluate.mockImplementation(async () => {
        sequence.push('evaluate');
        return resultOf(...actions);
      });

    it('leaves no post-commit effect when a HOLD failed and the APPROVE was excluded', async () => {
      const failedHold = {
        ...action('HOLD', 'failed'),
        parameters: { days: 3 },
        error: { code: 'ACTION_FAILED', message: 'no edge' },
      };
      const excludedApprove = { ...action('APPROVE', 'excluded'), error: excludedError };
      // The real shape of this edge case: the HOLD rolled back, so the invoice keeps its state and
      // stays pending; the trace is the only place that explains why.
      findInvoiceService.main.mockReset();
      findInvoiceService.main.mockResolvedValue({
        id: INVOICE_ID,
        stateId: 'state-extracted',
        state: extracted,
      });
      evaluatesTo(failedHold, excludedApprove);

      await service.main({ invoiceId: INVOICE_ID });

      expect(recorder.main).toHaveBeenCalledWith(
        expect.objectContaining({
          rules: [expect.objectContaining({ actions: [failedHold, excludedApprove] })],
        }),
        null,
        expect.anything(),
      );
      expect(sequence).toEqual(['begin', 'evaluate', 'record', 'commit']);
      expect(stateEnteredService.main).not.toHaveBeenCalled();
      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
      expect(pdfForwarder.main).not.toHaveBeenCalled();
      expect(supplierDocumentDelete.deleteStoredFile).not.toHaveBeenCalled();
    });

    it('does not take an excluded DELETE, HOLD or FORWARD_PDF for one that happened', async () => {
      findInvoiceService.main.mockReset();
      findInvoiceService.main
        .mockResolvedValueOnce({ id: INVOICE_ID, stateId: 'state-extracted', state: extracted })
        .mockResolvedValueOnce({
          id: INVOICE_ID,
          stateId: 'state-held',
          state: { code: 'BLOCKED', category: { code: 'WAITING' } },
        });
      evaluatesTo(
        {
          ...action('DELETE', 'excluded'),
          output: { deletedSupplierDocument: { supplierDocumentId: 'doc-1' } },
          error: excludedError,
        },
        {
          ...action('HOLD', 'excluded'),
          parameters: { days: 3 },
          output: { days: 3 },
          error: excludedError,
        },
        {
          ...action('FORWARD_PDF', 'excluded'),
          parameters: { recipients: ['a@x.test'] },
          output: { recipients: ['a@x.test'] },
          error: excludedError,
        },
      );

      await service.main({ invoiceId: INVOICE_ID });

      expect(holdReleaseProducer.schedule).not.toHaveBeenCalled();
      expect(pdfForwarder.main).not.toHaveBeenCalled();
      expect(supplierDocumentDelete.deleteStoredFile).not.toHaveBeenCalled();
      expect(findInvoiceService.main).toHaveBeenCalledTimes(2);
    });
  });

  describe('the item handed to the engine', () => {
    // An earlier test may leave an unconsumed `mockResolvedValueOnce` behind: start from a clean read.
    beforeEach(() => {
      findInvoiceService.main.mockReset();
      findInvoiceService.main.mockResolvedValue({
        id: INVOICE_ID,
        stateId: 'state-processing',
        state: extracted,
      });
    });

    it('main hands the evaluator the invoice unchanged: the discrepancies are read from the column, not carried', async () => {
      await service.main({ invoiceId: INVOICE_ID });

      const [entityType, item] = evaluator.evaluate.mock.calls[0];
      expect(entityType).toBe(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE);
      expect(item).toMatchObject({ id: INVOICE_ID, stateId: 'state-processing' });
      expect(item).not.toHaveProperty('stepTwoFieldReads');
    });

    it('identifySupplier hands the evaluator the invoice unchanged', async () => {
      const invoice = { id: INVOICE_ID, stateId: 'state-processing', state: extracted };
      findInvoiceService.main.mockResolvedValue(invoice);

      await service.identifySupplier({ invoiceId: INVOICE_ID });

      const [entityType, item] = evaluator.evaluate.mock.calls[0];
      expect(entityType).toBe(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
      );
      expect(item).toBe(invoice);
    });
  });
});
