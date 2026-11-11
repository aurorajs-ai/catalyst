import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalInvoiceOcrInvalidRequestError } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { UnrecoverableError } from 'bullmq';

import {
  BusinessPartnerPortalSupplierDocumentExtractionError,
  BusinessPartnerPortalSupplierDocumentExtractionWorker,
} from './business-partner-portal-supplier-document-extraction.worker.js';

const DISCARD_KEY =
  BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DISCARD_THRESHOLD;
const DOUBT_KEY =
  BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DOUBT_THRESHOLD;
const HEADER_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const POSITION_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoicePosition';

const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const INVOICE_ID = '33333333-3333-4333-8333-333333333333';
const FILE_BYTES = Buffer.from('%PDF-1.7 fake');
const RAW_RESPONSE = { analyzeResult: { content: 'fake' } };

const storedDocument = (overrides: Record<string, unknown> = {}) => ({
  id: DOCUMENT_ID,
  status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  ocrData: null,
  file: {
    filename: 'doc.pdf',
    relativePathSegments: ['business-partner-portal', 'supplier-document'],
    containerName: undefined,
    visibility: 'private',
  },
  ...overrides,
});

const ocrResult = (isInvoice: boolean, confidence: number) => ({
  classification: { isInvoice, confidence },
  extraFields: [],
  rawResponse: RAW_RESPONSE,
});

describe('BusinessPartnerPortalSupplierDocumentExtractionWorker', () => {
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  const ocr = { analyze: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn() };
  const customFieldDefinitions = { listActiveDefinitions: vi.fn() };
  // Active definition keys by entity type: what the operator configured as custom fields.
  let definitionKeys: Record<string, string[]>;
  const invoiceCreator = { main: vi.fn() };
  const completion = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  let config: Record<string, unknown>;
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
    config = { [DISCARD_KEY]: 0.3, [DOUBT_KEY]: 0.7 };
    definitionKeys = { [HEADER_ENTITY_TYPE]: ['PO Number'], [POSITION_ENTITY_TYPE]: [] };
    customFieldDefinitions.listActiveDefinitions.mockImplementation(async (entityType: string) =>
      (definitionKeys[entityType] ?? []).map((key) => ({ id: `id-${key}`, key })),
    );
    keyValueConfig.getKeyValue.mockImplementation(async (key: string) => config[key] ?? null);
    stored = storedDocument();
    findByIdService.main.mockImplementation(async () => stored);
    updateByIdService.main.mockImplementation(async (payload: { status?: string }) => {
      applyWrite(payload);
    });
    fileManager.readFile.mockResolvedValue(FILE_BYTES);
    ocr.analyze.mockResolvedValue(ocrResult(true, 0.95));
    invoiceCreator.main.mockResolvedValue(INVOICE_ID);
    completion.main.mockResolvedValue(undefined);
    findLegalEntityService.main.mockResolvedValue(null);
    worker = new BusinessPartnerPortalSupplierDocumentExtractionWorker(
      findByIdService as never,
      updateByIdService as never,
      fileManager as never,
      ocr as never,
      keyValueConfig as never,
      invoiceCreator as never,
      completion as never,
      customFieldDefinitions as never,
      findLegalEntityService as never,
    );
  });

  describe('classification', () => {
    it('marks PROCESSING first and hands the INVOICE outcome (ocrData, 0..100 score, classification, final status) to the invoice creator, not to a separate write', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(true, 0.87654));

      await worker.extract(DOCUMENT_ID);

      expect(writes()).toHaveLength(1);
      expect(writes()[0]).toMatchObject({
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
        sentForProcessingAt: expect.any(Date),
      });
      expect(documentOutcome()).toEqual({
        ocrData: RAW_RESPONSE,
        ocrConfidenceScore: 87.65,
        classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
        processedAt: expect.any(Date),
        errorCode: null,
        errorMessage: null,
      });
    });

    it('stores a NOT_INVOICE outcome in ONE plain write and creates no invoice', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(false, 0.87654));

      await worker.extract(DOCUMENT_ID);

      const [processing, final] = writes();
      expect(writes()).toHaveLength(2);
      expect(processing).toMatchObject({ status: 'PROCESSING' });
      expect(final).toEqual({
        id: DOCUMENT_ID,
        ocrData: RAW_RESPONSE,
        ocrConfidenceScore: 87.65,
        classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.NOT_INVOICE,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.DISCARDED,
        processedAt: expect.any(Date),
        errorCode: null,
        errorMessage: null,
      });
      expect(invoiceCreator.main).not.toHaveBeenCalled();
      expect(completion.main).not.toHaveBeenCalled();
    });

    it.each([
      // [isInvoice, confidence, classification, status]
      [false, 0.99, 'NOT_INVOICE', 'DISCARDED'],
      [true, 0.29, 'NOT_INVOICE', 'DISCARDED'],
      [true, 0.3, 'DOUBTFUL', 'PROCESSED'],
      [true, 0.69, 'DOUBTFUL', 'PROCESSED'],
      [true, 0.7, 'INVOICE', 'PROCESSED'],
      [true, 1, 'INVOICE', 'PROCESSED'],
    ])(
      'isInvoice=%s confidence=%s -> classification %s, status %s',
      async (isInvoice, confidence, classification, status) => {
        ocr.analyze.mockResolvedValue(ocrResult(isInvoice, confidence));

        await worker.extract(DOCUMENT_ID);

        expect(documentOutcome()).toMatchObject({ classification, status });
        expect(invoiceCreator.main).toHaveBeenCalledTimes(classification === 'NOT_INVOICE' ? 0 : 1);
      },
    );

    it('still stores the original response of a discarded document', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(false, 0.9));

      await worker.extract(DOCUMENT_ID);

      expect(documentOutcome()).toMatchObject({ ocrData: RAW_RESPONSE, ocrConfidenceScore: 90 });
    });
  });

  describe('purchase invoice creation (INVOICE and DOUBTFUL)', () => {
    const result = (confidence: number) => ({
      ...ocrResult(true, confidence),
      extraFields: [{ name: 'PO Number', value: 'PO-9', confidence: 0.8 }],
    });

    it('creates the invoice of an INVOICE document from the in-memory OCR result and the document legal entity', async () => {
      stored = storedDocument({ legalEntityId: 'le-1' });
      ocr.analyze.mockResolvedValue(result(0.95));

      await worker.extract(DOCUMENT_ID);

      expect(invoiceCreator.main).toHaveBeenCalledTimes(1);
      expect(invoiceCreator.main).toHaveBeenCalledWith({
        documentId: DOCUMENT_ID,
        legalEntityId: 'le-1',
        documentOutcome: expect.objectContaining({ classification: 'INVOICE' }),
        result: result(0.95),
      });
    });

    it('passes a null legal entity when the document has none', async () => {
      stored = storedDocument({ legalEntityId: null });

      await worker.extract(DOCUMENT_ID);

      expect(invoiceCreator.main.mock.calls[0][0].legalEntityId).toBeNull();
    });

    it('creates the invoice of a DOUBTFUL document and tells the completion to leave it in review', async () => {
      ocr.analyze.mockResolvedValue(result(0.5));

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
      ocr.analyze.mockResolvedValue(result(0.95));

      await worker.extract(DOCUMENT_ID);

      expect(order).toEqual(['created', 'completed']);
      expect(completion.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        isDoubtful: false,
        extraFields: [{ name: 'PO Number', value: 'PO-9', confidence: 0.8 }],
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
        extraFieldNames: ['PO Number', 'Delivery Note', 'Locator'],
        legalEntityTin: null,
      });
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
        extraFieldNames: ['PO Number', 'Locator'],
        legalEntityTin: null,
      });
    });

    it('never reads the extra field names from key-value', async () => {
      await worker.extract(DOCUMENT_ID);

      const keys = keyValueConfig.getKeyValue.mock.calls.map(([key]) => key);
      expect(keys).toHaveLength(2);
      expect(keys).toEqual(expect.arrayContaining([DISCARD_KEY, DOUBT_KEY]));
    });

    it('lets a failed definition read propagate as a retryable error, before any OCR call or write', async () => {
      customFieldDefinitions.listActiveDefinitions.mockRejectedValue(new Error('db down'));

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toMatchObject({ message: 'db down' });
      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(ocr.analyze).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('reads the configuration on every job, so a changed threshold applies to the next one', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(true, 0.5));

      await worker.extract(DOCUMENT_ID);
      expect(documentOutcome()).toMatchObject({ classification: 'DOUBTFUL' });

      config[DOUBT_KEY] = 0.4;
      invoiceCreator.main.mockClear();
      stored = storedDocument(); // a second document: the first one is already PROCESSED
      await worker.extract(DOCUMENT_ID);
      expect(documentOutcome()).toMatchObject({ classification: 'INVOICE' });
    });

    it.each([DISCARD_KEY, DOUBT_KEY])(
      'a key without value (%s) fails with an unrecoverable CONFIG_MISSING naming the key, before any OCR call or write',
      async (key) => {
        delete config[key];

        const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(UnrecoverableError);
        expect(error).toBeInstanceOf(BusinessPartnerPortalSupplierDocumentExtractionError);
        expect(error).toMatchObject({ code: 'CONFIG_MISSING' });
        expect((error as Error).message).toContain(key);
        expect(ocr.analyze).not.toHaveBeenCalled();
        expect(fileManager.readFile).not.toHaveBeenCalled();
        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it.each([
      [DISCARD_KEY, 1.5],
      [DISCARD_KEY, -0.1],
      [DOUBT_KEY, 'high'],
      [DOUBT_KEY, Number.NaN],
    ])(
      'an invalid value for %s (%j) fails with an unrecoverable CONFIG_INVALID',
      async (key, value) => {
        config[key] = value;

        const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(UnrecoverableError);
        expect(error).toMatchObject({ code: 'CONFIG_INVALID' });
        expect((error as Error).message).toContain(key);
        expect(ocr.analyze).not.toHaveBeenCalled();
      },
    );
  });

  describe('legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)', () => {
    const LEGAL_ENTITY_ID = '44444444-4444-4444-8444-444444444444';

    it('passes the tin of the document legal entity', async () => {
      stored = storedDocument({ legalEntityId: LEGAL_ENTITY_ID });
      findLegalEntityService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID, tin: 'A84523505' });

      await worker.extract(DOCUMENT_ID);

      expect(findLegalEntityService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID);
      expect(ocr.analyze).toHaveBeenCalledWith(
        expect.objectContaining({ legalEntityTin: 'A84523505' }),
      );
    });

    it('passes null, without reading any legal entity, when the document has none', async () => {
      stored = storedDocument({ legalEntityId: null });
      findLegalEntityService.main.mockResolvedValue({ id: 'other', tin: 'A84523505' });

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

  describe('configuration read failures', () => {
    it('turns an error thrown while reading a key into an unrecoverable CONFIG_INVALID naming the key', async () => {
      keyValueConfig.getKeyValue.mockImplementation(async (key: string) => {
        if (key === DOUBT_KEY) throw new SyntaxError('Unexpected token } in JSON');
        return config[key] ?? null;
      });

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnrecoverableError);
      expect(error).toMatchObject({ code: 'CONFIG_INVALID' });
      expect((error as Error).message).toContain(DOUBT_KEY);
      expect(ocr.analyze).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('maps an invalid-request error of the OCR port to an unrecoverable CONFIG_INVALID', async () => {
      ocr.analyze.mockRejectedValue(
        new BusinessPartnerPortalInvoiceOcrInvalidRequestError('too many extra fields'),
      );

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnrecoverableError);
      expect(error).toMatchObject({ code: 'CONFIG_INVALID' });
      expect((error as Error).message).toContain('too many extra fields');
      expect((error as Error).message).toContain('custom field definitions');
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

  describe('write-once ocrData (BR-BPP-SUPPLIER-DOCUMENT-005)', () => {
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
      ocr.analyze.mockRejectedValue(new Error('Azure Document Intelligence analysis failed'));

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(writes()).toHaveLength(1); // only the PROCESSING write, never a final one
    });
  });

  describe('process', () => {
    it('extracts the document named by the job payload', async () => {
      await worker.process({ data: { documentId: DOCUMENT_ID } } as never);

      expect(findByIdService.main).toHaveBeenCalledWith(DOCUMENT_ID);
      expect(ocr.analyze).toHaveBeenCalledTimes(1);
    });
  });

  describe('onWorkerFailed', () => {
    const job = (attemptsMade: number, attempts = 5) =>
      ({
        data: { documentId: DOCUMENT_ID },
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

    it('records errorCode, message, retryCount and lastRetryAt but leaves the status alone while retries remain', async () => {
      await worker.onWorkerFailed(job(2), new Error('Azure timeout'));

      expect(writes()).toEqual([
        {
          id: DOCUMENT_ID,
          errorCode: 'OCR_FAILED',
          errorMessage: 'Azure timeout',
          retryCount: 2,
          lastRetryAt: new Date('2026-10-05T10:00:00.000Z'),
        },
      ]);
    });

    it('sets ERROR and processedAt when the attempts are exhausted', async () => {
      await worker.onWorkerFailed(job(5), new Error('Azure timeout'));

      expect(writes()[0]).toMatchObject({
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
        processedAt: new Date('2026-10-05T10:00:00.000Z'),
        retryCount: 5,
      });
    });

    it('treats a job without configured attempts as exhausted after its first failure', async () => {
      await worker.onWorkerFailed(
        { data: { documentId: DOCUMENT_ID }, attemptsMade: 1, opts: {} } as never,
        new Error('boom'),
      );

      expect(writes()[0]).toMatchObject({ status: 'ERROR' });
    });

    it('sets ERROR immediately for an unrecoverable error, with its own errorCode', async () => {
      const error = new BusinessPartnerPortalSupplierDocumentExtractionError(
        'CONFIG_MISSING',
        `Key-value "${DISCARD_KEY}" has no value`,
      );

      await worker.onWorkerFailed(job(1), error);

      expect(writes()[0]).toMatchObject({
        status: 'ERROR',
        errorCode: 'CONFIG_MISSING',
        errorMessage: `Key-value "${DISCARD_KEY}" has no value`,
        retryCount: 1,
      });
    });

    it('never writes ocrData, whatever the failure', async () => {
      await worker.onWorkerFailed(job(5), new Error('boom'));

      expect(writes()[0]).not.toHaveProperty('ocrData');
      expect(writes()[0]).not.toHaveProperty('ocrConfidenceScore');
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
