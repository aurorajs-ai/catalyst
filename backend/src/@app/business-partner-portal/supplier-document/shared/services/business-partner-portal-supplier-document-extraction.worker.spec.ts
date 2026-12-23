import {
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalInvoiceOcrInvalidRequestError } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { UnrecoverableError } from 'bullmq';

import {
  BusinessPartnerPortalSupplierDocumentExtractionError,
  BusinessPartnerPortalSupplierDocumentExtractionWorker,
} from './business-partner-portal-supplier-document-extraction.worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

const HEADER_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const POSITION_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoicePosition';

const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const INVOICE_ID = '33333333-3333-4333-8333-333333333333';
const FILE_BYTES = Buffer.from('%PDF-1.7 fake');
const RAW_RESPONSE = { classification: { isInvoice: true }, fake: true };

const storedDocument = (overrides: Record<string, unknown> = {}) => ({
  id: DOCUMENT_ID,
  status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  ocrData: null,
  file: {
    filename: 'doc.pdf',
    mimetype: 'application/pdf',
    relativePathSegments: ['business-partner-portal', 'supplier-document'],
    containerName: undefined,
    visibility: 'private',
  },
  ...overrides,
});

// A reading whose figures add up and whose key fields are read: not doubtful.
const ocrResult = (
  overrides: {
    isInvoice?: boolean;
    needsReview?: boolean;
    reviewReason?: string | null;
    header?: Record<string, unknown>;
    taxes?: Array<Record<string, unknown>>;
  } = {},
) => ({
  classification: {
    isInvoice: overrides.isInvoice ?? true,
    needsReview: overrides.needsReview ?? false,
    reviewReason: overrides.reviewReason ?? null,
  },
  header: {
    invoiceNumber: 'F-1',
    invoiceDate: '2026-01-31',
    subtotal: 100,
    totalTax: 21,
    total: 121,
    ...overrides.header,
  },
  lines: [],
  taxes: overrides.taxes ?? [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: [],
  reading: {
    agent: 'invoice-step-one',
    version: '1.0',
    runId: 'run-1',
    model: 'claude-fictitious',
  },
  rawResponse: RAW_RESPONSE,
});

describe('BusinessPartnerPortalSupplierDocumentExtractionWorker', () => {
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  const ocr = { analyze: vi.fn() };
  const customFieldDefinitions = { listActiveDefinitions: vi.fn() };
  // Active definition keys by entity type: what the operator configured as custom fields.
  let definitionKeys: Record<string, string[]>;
  const invoiceCreator = { main: vi.fn() };
  const completion = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  let worker: BusinessPartnerPortalSupplierDocumentExtractionWorker;
  let stored: ReturnType<typeof storedDocument>;

  // The fake store follows the status the worker writes, so its final re-read sees PROCESSING.
  const applyWrite = (payload: { status?: string }) => {
    if (payload.status) stored = { ...stored, status: payload.status as never };
  };

  const writes = (): Array<Record<string, unknown>> =>
    updateByIdService.main.mock.calls.map(([payload]) => payload);

  // What the extraction decided about the document: an INVOICE or DOUBTFUL document hands it to
  // the invoice creator (one transaction with the invoice), any other one is a plain write.
  const documentOutcome = (): Record<string, unknown> =>
    invoiceCreator.main.mock.calls.length > 0
      ? invoiceCreator.main.mock.calls[0][0].documentOutcome
      : writes().at(-1)!;

  beforeEach(() => {
    vi.clearAllMocks();
    definitionKeys = { [HEADER_ENTITY_TYPE]: ['PO Number'], [POSITION_ENTITY_TYPE]: [] };
    customFieldDefinitions.listActiveDefinitions.mockImplementation(async (entityType: string) =>
      (definitionKeys[entityType] ?? []).map((key) => ({ id: `id-${key}`, key })),
    );
    stored = storedDocument();
    findByIdService.main.mockImplementation(async () => stored);
    updateByIdService.main.mockImplementation(async (payload: { status?: string }) => {
      applyWrite(payload);
    });
    fileManager.readFile.mockResolvedValue(FILE_BYTES);
    ocr.analyze.mockResolvedValue(ocrResult());
    invoiceCreator.main.mockResolvedValue(INVOICE_ID);
    completion.main.mockResolvedValue(undefined);
    findLegalEntityService.main.mockResolvedValue(null);
    worker = new BusinessPartnerPortalSupplierDocumentExtractionWorker(
      findByIdService as never,
      updateByIdService as never,
      fileManager as never,
      ocr as never,
      invoiceCreator as never,
      completion as never,
      customFieldDefinitions as never,
      findLegalEntityService as never,
    );
  });

  describe('classification (BR-BPP-SUPPLIER-DOCUMENT-027)', () => {
    it('marks PROCESSING first and hands the INVOICE outcome (ocrData, classification, final status) to the invoice creator, not to a separate write', async () => {
      await worker.extract(DOCUMENT_ID);

      expect(writes()).toHaveLength(1);
      expect(writes()[0]).toMatchObject({
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
        sentForProcessingAt: expect.any(Date),
      });
      expect(documentOutcome()).toEqual({
        ocrData: RAW_RESPONSE,
        classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
        processedAt: expect.any(Date),
        errorCode: null,
        errorMessage: null,
      });
    });

    it('stores no confidence score of any kind (BR-BPP-SUPPLIER-DOCUMENT-028)', async () => {
      await worker.extract(DOCUMENT_ID);

      expect(documentOutcome()).not.toHaveProperty('ocrConfidenceScore');
    });

    it('stores a NOT_INVOICE outcome in ONE plain write and creates no invoice', async () => {
      ocr.analyze.mockResolvedValue(ocrResult({ isInvoice: false }));

      await worker.extract(DOCUMENT_ID);

      const [processing, final] = writes();
      expect(writes()).toHaveLength(2);
      expect(processing).toMatchObject({ status: 'PROCESSING' });
      expect(final).toEqual({
        id: DOCUMENT_ID,
        ocrData: RAW_RESPONSE,
        classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.NOT_INVOICE,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.DISCARDED,
        processedAt: expect.any(Date),
        errorCode: null,
        errorMessage: null,
      });
      expect(invoiceCreator.main).not.toHaveBeenCalled();
      expect(completion.main).not.toHaveBeenCalled();
    });

    it('is NOT_INVOICE only because the model said isInvoice = false, whatever the figures', async () => {
      ocr.analyze.mockResolvedValue(
        ocrResult({ isInvoice: false, needsReview: true, header: { total: null } }),
      );

      await worker.extract(DOCUMENT_ID);

      expect(documentOutcome()).toMatchObject({
        classification: 'NOT_INVOICE',
        status: 'DISCARDED',
      });
    });

    it.each([
      ['the model asks for review', { needsReview: true, reviewReason: 'smudged' }],
      ['the invoice number is missing', { header: { invoiceNumber: null } }],
      ['the date is missing', { header: { invoiceDate: null } }],
      ['the total is missing', { header: { total: null } }],
      ['base + tax differ from the total by more than a cent', { header: { total: 121.5 } }],
    ])('is DOUBTFUL, still PROCESSED, when %s', async (_label, overrides) => {
      ocr.analyze.mockResolvedValue(ocrResult(overrides));

      await worker.extract(DOCUMENT_ID);

      expect(documentOutcome()).toMatchObject({ classification: 'DOUBTFUL', status: 'PROCESSED' });
      expect(invoiceCreator.main).toHaveBeenCalledTimes(1);
    });

    it('is INVOICE, not DOUBTFUL, with a difference of exactly one cent', async () => {
      ocr.analyze.mockResolvedValue(ocrResult({ header: { total: 121.01 } }));

      await worker.extract(DOCUMENT_ID);

      expect(documentOutcome()).toMatchObject({ classification: 'INVOICE' });
    });

    it('still stores the original response of a discarded document', async () => {
      ocr.analyze.mockResolvedValue(ocrResult({ isInvoice: false }));

      await worker.extract(DOCUMENT_ID);

      expect(documentOutcome()).toMatchObject({ ocrData: RAW_RESPONSE });
    });
  });

  describe('purchase invoice creation (INVOICE and DOUBTFUL)', () => {
    const result = (overrides: Parameters<typeof ocrResult>[0] = {}) => ({
      ...ocrResult(overrides),
      extraFields: [{ name: 'PO Number', value: 'PO-9' }],
    });

    it('creates the invoice of an INVOICE document from the in-memory OCR result and the document legal entity', async () => {
      stored = storedDocument({ legalEntityId: 'le-1' });
      ocr.analyze.mockResolvedValue(result());

      await worker.extract(DOCUMENT_ID);

      expect(invoiceCreator.main).toHaveBeenCalledTimes(1);
      expect(invoiceCreator.main).toHaveBeenCalledWith({
        documentId: DOCUMENT_ID,
        legalEntityId: 'le-1',
        documentOutcome: expect.objectContaining({ classification: 'INVOICE' }),
        result: result(),
        doubtReasons: [],
      });
    });

    it('passes a null legal entity when the document has none', async () => {
      stored = storedDocument({ legalEntityId: null });

      await worker.extract(DOCUMENT_ID);

      expect(invoiceCreator.main.mock.calls[0][0].legalEntityId).toBeNull();
    });

    it('hands the doubt reasons to the invoice creator so they are stored with the invoice', async () => {
      ocr.analyze.mockResolvedValue(result({ needsReview: true, reviewReason: 'smudged' }));

      await worker.extract(DOCUMENT_ID);

      expect(invoiceCreator.main.mock.calls[0][0].doubtReasons).toEqual([
        { code: 'MODEL_NEEDS_REVIEW', reviewReason: 'smudged' },
      ]);
    });

    it('creates the invoice of a DOUBTFUL document and tells the completion it is doubtful', async () => {
      ocr.analyze.mockResolvedValue(result({ needsReview: true }));

      await worker.extract(DOCUMENT_ID);

      expect(invoiceCreator.main.mock.calls[0][0].documentOutcome).toMatchObject({
        classification: 'DOUBTFUL',
      });
      expect(completion.main).toHaveBeenCalledWith(expect.objectContaining({ isDoubtful: true }));
    });

    it('completes the created invoice with the extra fields found and the configured names, after the commit', async () => {
      const order: string[] = [];
      invoiceCreator.main.mockImplementation(async () => {
        order.push('created');
        return INVOICE_ID;
      });
      completion.main.mockImplementation(async () => {
        order.push('completed');
      });
      definitionKeys[HEADER_ENTITY_TYPE] = ['PO Number', 'Delivery Note'];
      ocr.analyze.mockResolvedValue(result());

      await worker.extract(DOCUMENT_ID);

      expect(order).toEqual(['created', 'completed']);
      expect(completion.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        isDoubtful: false,
        extraFields: [{ name: 'PO Number', value: 'PO-9' }],
        configuredExtraFieldNames: ['PO Number', 'Delivery Note'],
      });
    });

    it('lets a failed creation propagate as a retryable error: no completion, no further write', async () => {
      invoiceCreator.main.mockRejectedValue(new Error('position insert failed'));

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toMatchObject({ message: 'position insert failed' });
      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(completion.main).not.toHaveBeenCalled();
      expect(writes()).toHaveLength(1); // only the PROCESSING write: the retry repeats the OCR
    });
  });

  describe('configuration', () => {
    it('asks the OCR for the keys of the active header and position definitions, header first, without duplicates', async () => {
      definitionKeys[HEADER_ENTITY_TYPE] = ['PO Number', 'Delivery Note'];
      definitionKeys[POSITION_ENTITY_TYPE] = ['Locator', 'PO Number'];

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledWith({
        content: FILE_BYTES,
        mediaType: 'application/pdf',
        documentReference: DOCUMENT_ID,
        extraFieldNames: ['PO Number', 'Delivery Note', 'Locator'],
        legalEntityTin: null,
      });
    });

    it('asks for ENCRYPTED fields too, and stores no value of them in ocrData', async () => {
      customFieldDefinitions.listActiveDefinitions.mockImplementation(async (entityType: string) =>
        entityType === HEADER_ENTITY_TYPE
          ? [
              { id: 'id-pin', key: 'accessPin', type: 'ENCRYPTED' },
              { id: 'id-po', key: 'PO Number', type: 'TEXT' },
            ]
          : [{ id: 'id-lot', key: 'lotSecret', type: 'ENCRYPTED' }],
      );
      const extraFields = [
        { name: 'accessPin', value: 'sentinel-pin' },
        { name: 'PO Number', value: 'PO-1' },
        { name: 'lotSecret', value: 'sentinel-lot' },
        { name: 'Access PIN', value: 'sentinel-pin' },
      ];
      const result = { ...ocrResult(), extraFields, rawResponse: { total: 1, extraFields } };
      ocr.analyze.mockResolvedValue(result);

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledWith(
        expect.objectContaining({ extraFieldNames: ['accessPin', 'PO Number', 'lotSecret'] }),
      );
      expect(invoiceCreator.main.mock.calls[0]![0].documentOutcome.ocrData).toEqual({
        total: 1,
        extraFields: [{ name: 'PO Number', value: 'PO-1' }],
      });
      // The values themselves go on, to be encrypted by the value store.
      expect(completion.main).toHaveBeenCalledWith(expect.objectContaining({ extraFields }));
    });

    it('reads the definitions of the two invoice entity types only', async () => {
      await worker.extract(DOCUMENT_ID);

      expect(customFieldDefinitions.listActiveDefinitions.mock.calls.map(([type]) => type)).toEqual(
        [HEADER_ENTITY_TYPE, POSITION_ENTITY_TYPE],
      );
    });

    it('asks for no extra fields, without failing, when no definition exists (a fresh install)', async () => {
      definitionKeys = {};

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledWith({
        content: FILE_BYTES,
        mediaType: 'application/pdf',
        documentReference: DOCUMENT_ID,
        extraFieldNames: [],
        legalEntityTin: null,
      });
      expect(invoiceCreator.main).toHaveBeenCalledTimes(1);
    });

    it('reads the definitions on every job, so a definition created meanwhile is asked for on the next one', async () => {
      await worker.extract(DOCUMENT_ID);
      definitionKeys[HEADER_ENTITY_TYPE] = ['PO Number', 'Locator'];
      stored = storedDocument();

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenLastCalledWith({
        content: FILE_BYTES,
        mediaType: 'application/pdf',
        documentReference: DOCUMENT_ID,
        extraFieldNames: ['PO Number', 'Locator'],
        legalEntityTin: null,
      });
    });

    it('lets a failed definition read propagate as a retryable error, before any OCR call or write', async () => {
      customFieldDefinitions.listActiveDefinitions.mockRejectedValue(new Error('db down'));

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toMatchObject({ message: 'db down' });
      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(ocr.analyze).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  describe('legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-027)', () => {
    const LEGAL_ENTITY_ID = '44444444-4444-4444-8444-444444444444';

    it('passes the tin of the document legal entity', async () => {
      stored = storedDocument({ legalEntityId: LEGAL_ENTITY_ID });
      findLegalEntityService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID, tin: 'A70000021' });

      await worker.extract(DOCUMENT_ID);

      expect(findLegalEntityService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID);
      expect(ocr.analyze).toHaveBeenCalledWith(
        expect.objectContaining({ legalEntityTin: 'A70000021' }),
      );
    });

    it('passes null, without reading any legal entity, when the document has none', async () => {
      stored = storedDocument({ legalEntityId: null });
      findLegalEntityService.main.mockResolvedValue({ id: 'other', tin: 'A70000021' });

      await worker.extract(DOCUMENT_ID);

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(ocr.analyze).toHaveBeenCalledWith(expect.objectContaining({ legalEntityTin: null }));
    });

    it('passes null and still runs the OCR when the legal entity no longer exists', async () => {
      stored = storedDocument({ legalEntityId: LEGAL_ENTITY_ID });
      findLegalEntityService.main.mockResolvedValue(null);

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledTimes(1);
      expect(ocr.analyze).toHaveBeenCalledWith(expect.objectContaining({ legalEntityTin: null }));
      expect(invoiceCreator.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('model configuration (BR-BPP-SUPPLIER-DOCUMENT-045)', () => {
    it('reads no key-value itself: the agent version chooses the model', async () => {
      await expect(worker.extract(DOCUMENT_ID)).resolves.toBeUndefined();

      expect(ocr.analyze).toHaveBeenCalledTimes(1);
    });

    it('maps an invalid-request error of the OCR port (no model, a refusal, a cut answer) to an unrecoverable CONFIG_INVALID', async () => {
      ocr.analyze.mockRejectedValue(
        new BusinessPartnerPortalInvoiceOcrInvalidRequestError('the model key has no value'),
      );

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnrecoverableError);
      expect(error).toBeInstanceOf(BusinessPartnerPortalSupplierDocumentExtractionError);
      expect(error).toMatchObject({ code: 'CONFIG_INVALID' });
      expect((error as Error).message).toContain('the model key has no value');
    });
  });

  describe('status guard', () => {
    it.each(['PENDING_UPLOAD', 'PROCESSED', 'DISCARDED', 'VALIDATED', 'REJECTED', 'ERROR'])(
      'does not extract or write anything for a document in %s',
      async (status) => {
        findByIdService.main.mockResolvedValue(storedDocument({ status }));

        await worker.extract(DOCUMENT_ID);

        expect(ocr.analyze).not.toHaveBeenCalled();
        expect(fileManager.readFile).not.toHaveBeenCalled();
        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it('extracts a document left in PROCESSING (a retry of its own job)', async () => {
      findByIdService.main.mockResolvedValue(
        storedDocument({ status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING }),
      );

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledTimes(1);
      expect(documentOutcome()).toMatchObject({ status: 'PROCESSED' });
    });

    it('skips the final write when an operator changed the status while the OCR ran', async () => {
      findByIdService.main
        .mockResolvedValueOnce(storedDocument())
        .mockResolvedValueOnce(
          storedDocument({ status: BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED }),
        );

      await worker.extract(DOCUMENT_ID);

      expect(writes()).toHaveLength(1); // only the PROCESSING write
      expect(writes()[0]).toMatchObject({ status: 'PROCESSING' });
      expect(invoiceCreator.main).not.toHaveBeenCalled();
      expect(completion.main).not.toHaveBeenCalled();
    });
  });

  describe('ocrData is written only by the pipeline, once (BR-BPP-SUPPLIER-DOCUMENT-040)', () => {
    it('does not call the OCR, read the file or write anything when ocrData is already set', async () => {
      findByIdService.main.mockResolvedValue(storedDocument({ ocrData: { already: 'extracted' } }));

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).not.toHaveBeenCalled();
      expect(fileManager.readFile).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  describe('reading the document', () => {
    it('reads the stored file with the descriptor fields the storage adapter resolves', async () => {
      await worker.extract(DOCUMENT_ID);

      expect(fileManager.readFile).toHaveBeenCalledWith({
        filename: 'doc.pdf',
        relativePathSegments: ['business-partner-portal', 'supplier-document'],
        containerName: undefined,
        visibility: 'private',
      });
    });

    it('marks PROCESSING before the file is read, so a slow OCR is visible', async () => {
      const order: string[] = [];
      updateByIdService.main.mockImplementation(async (payload: { status?: string }) => {
        applyWrite(payload);
        order.push(`write:${payload.status}`);
      });
      fileManager.readFile.mockImplementation(async () => {
        order.push('read');
        return FILE_BYTES;
      });
      invoiceCreator.main.mockImplementation(async () => {
        order.push('create-invoice');
        return INVOICE_ID;
      });

      await worker.extract(DOCUMENT_ID);

      expect(order).toEqual(['write:PROCESSING', 'read', 'create-invoice']);
    });

    it('fails unrecoverably with DOCUMENT_NOT_FOUND when the document no longer exists', async () => {
      findByIdService.main.mockResolvedValue(null);

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnrecoverableError);
      expect(error).toMatchObject({ code: 'DOCUMENT_NOT_FOUND' });
    });

    it('fails unrecoverably with FILE_MISSING when the document has no stored file', async () => {
      findByIdService.main.mockResolvedValue(storedDocument({ file: null }));

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnrecoverableError);
      expect(error).toMatchObject({ code: 'FILE_MISSING' });
      expect(ocr.analyze).not.toHaveBeenCalled();
    });

    it('lets an OCR failure propagate as a retryable error', async () => {
      ocr.analyze.mockRejectedValue(new Error('Anthropic analysis failed'));

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(writes()).toHaveLength(1); // only the PROCESSING write, never a final one
    });
  });

  describe('process', () => {
    it('extracts the document named by the job payload', async () => {
      await worker.process({
        data: { documentId: DOCUMENT_ID, __requestContext: JOB_ENVELOPE },
      } as never);

      expect(findByIdService.main).toHaveBeenCalledWith(DOCUMENT_ID);
      expect(ocr.analyze).toHaveBeenCalledTimes(1);
    });

    it('runs the extraction inside the context of the job envelope', async () => {
      const observed: unknown[] = [];
      findByIdService.main.mockImplementation(async () => {
        observed.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
        return undefined;
      });

      await worker
        .process({ data: { documentId: DOCUMENT_ID, __requestContext: JOB_ENVELOPE } } as never)
        .catch(() => undefined);

      expect(observed).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('rejects a job without envelope and reads no document', async () => {
      await expect(worker.process({ data: { documentId: DOCUMENT_ID } } as never)).rejects.toThrow(
        RequestContextEnvelopeMissingError,
      );

      expect(findByIdService.main).not.toHaveBeenCalled();
      expect(ocr.analyze).not.toHaveBeenCalled();
    });
  });

  describe('onWorkerFailed', () => {
    const job = (attemptsMade: number, attempts = 5) =>
      ({
        data: { documentId: DOCUMENT_ID, __requestContext: JOB_ENVELOPE },
        attemptsMade,
        opts: { attempts },
      }) as never;

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-10-05T10:00:00.000Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('records the failure inside the context of the job envelope', async () => {
      const contexts: unknown[] = [];
      updateByIdService.main.mockImplementation(async () => {
        contexts.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
      });

      await worker.onWorkerFailed(job(5), new Error('Anthropic timeout'));

      expect(contexts).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('records errorCode, message, retryCount and lastRetryAt but leaves the status alone while retries remain', async () => {
      await worker.onWorkerFailed(job(2), new Error('Anthropic timeout'));

      expect(writes()).toEqual([
        {
          id: DOCUMENT_ID,
          errorCode: 'OCR_FAILED',
          errorMessage: 'Anthropic timeout',
          retryCount: 2,
          lastRetryAt: new Date('2026-10-05T10:00:00.000Z'),
        },
      ]);
    });

    it('sets ERROR and processedAt when the attempts are exhausted', async () => {
      await worker.onWorkerFailed(job(5), new Error('Anthropic timeout'));

      expect(writes()[0]).toMatchObject({
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
        processedAt: new Date('2026-10-05T10:00:00.000Z'),
        retryCount: 5,
      });
    });

    it('treats a job without configured attempts as exhausted after its first failure', async () => {
      await worker.onWorkerFailed(
        {
          data: { documentId: DOCUMENT_ID, __requestContext: JOB_ENVELOPE },
          attemptsMade: 1,
          opts: {},
        } as never,
        new Error('boom'),
      );

      expect(writes()[0]).toMatchObject({ status: 'ERROR' });
    });

    it('sets ERROR immediately for an unrecoverable error, with its own errorCode', async () => {
      const error = new BusinessPartnerPortalSupplierDocumentExtractionError(
        'CONFIG_INVALID',
        'The model key has no value',
      );

      await worker.onWorkerFailed(job(1), error);

      expect(writes()[0]).toMatchObject({
        status: 'ERROR',
        errorCode: 'CONFIG_INVALID',
        errorMessage: 'The model key has no value',
        retryCount: 1,
      });
    });

    it('never writes ocrData, whatever the failure', async () => {
      await worker.onWorkerFailed(job(5), new Error('boom'));

      expect(writes()[0]).not.toHaveProperty('ocrData');
    });

    it('does not throw (it runs inside a worker event listener) when the write itself fails', async () => {
      updateByIdService.main.mockRejectedValue(new Error('db down'));

      await expect(worker.onWorkerFailed(job(5), new Error('boom'))).resolves.toBeUndefined();
    });

    it.each(['VALIDATED', 'REJECTED', 'PROCESSED', 'DISCARDED', 'ERROR'])(
      'writes nothing when the document is already in %s',
      async (status) => {
        findByIdService.main.mockResolvedValue(storedDocument({ status }));

        await worker.onWorkerFailed(job(5), new Error('boom'));

        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it('writes the failure bookkeeping for a document in PROCESSING', async () => {
      findByIdService.main.mockResolvedValue(
        storedDocument({ status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING }),
      );

      await worker.onWorkerFailed(job(5), new Error('boom'));

      expect(writes()[0]).toMatchObject({ status: 'ERROR' });
    });

    it('does not throw when re-reading the document fails', async () => {
      findByIdService.main.mockRejectedValue(new Error('db down'));

      await expect(worker.onWorkerFailed(job(5), new Error('boom'))).resolves.toBeUndefined();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('ignores a failed event that carries no job', async () => {
      await worker.onWorkerFailed(undefined, new Error('boom'));

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });
});
