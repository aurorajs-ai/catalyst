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
const EXTRA_KEY =
  BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_EXTRA_FIELD_NAMES;

const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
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
  rawResponse: RAW_RESPONSE,
});

describe('BusinessPartnerPortalSupplierDocumentExtractionWorker', () => {
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  const ocr = { analyze: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn() };
  let config: Record<string, unknown>;
  let worker: BusinessPartnerPortalSupplierDocumentExtractionWorker;
  let stored: ReturnType<typeof storedDocument>;

  // The fake store follows the status the worker writes, so its final re-read sees PROCESSING.
  const applyWrite = (payload: { status?: string }) => {
    if (payload.status) stored = { ...stored, status: payload.status as never };
  };

  const writes = (): Array<Record<string, unknown>> =>
    updateByIdService.main.mock.calls.map(([payload]) => payload);

  beforeEach(() => {
    vi.clearAllMocks();
    config = { [DISCARD_KEY]: 0.3, [DOUBT_KEY]: 0.7, [EXTRA_KEY]: ['PO Number'] };
    keyValueConfig.getKeyValue.mockImplementation(async (key: string) => config[key] ?? null);
    stored = storedDocument();
    findByIdService.main.mockImplementation(async () => stored);
    updateByIdService.main.mockImplementation(async (payload: { status?: string }) => {
      applyWrite(payload);
    });
    fileManager.readFile.mockResolvedValue(FILE_BYTES);
    ocr.analyze.mockResolvedValue(ocrResult(true, 0.95));
    worker = new BusinessPartnerPortalSupplierDocumentExtractionWorker(
      findByIdService as never,
      updateByIdService as never,
      fileManager as never,
      ocr as never,
      keyValueConfig as never,
    );
  });

  describe('classification', () => {
    it('stores ocrData, the 0..100 score, the classification and the final status in ONE write', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(true, 0.87654));

      await worker.extract(DOCUMENT_ID);

      const [processing, final] = writes();
      expect(writes()).toHaveLength(2);
      expect(processing).toMatchObject({
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
        sentForProcessingAt: expect.any(Date),
      });
      expect(final).toEqual({
        id: DOCUMENT_ID,
        ocrData: RAW_RESPONSE,
        ocrConfidenceScore: 87.65,
        classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
        processedAt: expect.any(Date),
        errorCode: null,
        errorMessage: null,
      });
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

        expect(writes().at(-1)).toMatchObject({ classification, status });
      },
    );

    it('still stores the original response of a discarded document', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(false, 0.9));

      await worker.extract(DOCUMENT_ID);

      expect(writes().at(-1)).toMatchObject({ ocrData: RAW_RESPONSE, ocrConfidenceScore: 90 });
    });
  });

  describe('configuration', () => {
    it('passes the configured extra field names to the OCR port together with the file bytes', async () => {
      config[EXTRA_KEY] = ['PO Number', 'Delivery Note'];

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledWith({
        content: FILE_BYTES,
        extraFieldNames: ['PO Number', 'Delivery Note'],
      });
    });

    it('accepts an empty list of extra fields', async () => {
      config[EXTRA_KEY] = [];

      await worker.extract(DOCUMENT_ID);

      expect(ocr.analyze).toHaveBeenCalledWith({ content: FILE_BYTES, extraFieldNames: [] });
    });

    it('reads the configuration on every job, so a changed threshold applies to the next one', async () => {
      ocr.analyze.mockResolvedValue(ocrResult(true, 0.5));

      await worker.extract(DOCUMENT_ID);
      expect(writes().at(-1)).toMatchObject({ classification: 'DOUBTFUL' });

      config[DOUBT_KEY] = 0.4;
      stored = storedDocument(); // a second document: the first one is already PROCESSED
      await worker.extract(DOCUMENT_ID);
      expect(writes().at(-1)).toMatchObject({ classification: 'INVOICE' });
    });

    it.each([DISCARD_KEY, DOUBT_KEY, EXTRA_KEY])(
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
      [EXTRA_KEY, 'PO Number'],
      [EXTRA_KEY, ['PO Number', 7]],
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

  describe('configuration read failures', () => {
    it('turns an error thrown while reading a key into an unrecoverable CONFIG_INVALID naming the key', async () => {
      keyValueConfig.getKeyValue.mockImplementation(async (key: string) => {
        if (key === EXTRA_KEY) throw new SyntaxError('Unexpected token } in JSON');
        return config[key] ?? null;
      });

      const error = await worker.extract(DOCUMENT_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnrecoverableError);
      expect(error).toMatchObject({ code: 'CONFIG_INVALID' });
      expect((error as Error).message).toContain(EXTRA_KEY);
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
      expect((error as Error).message).toContain(
        'businessPartnerPortal.documentExtraction.extraFieldNames',
      );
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
      expect(writes().at(-1)).toMatchObject({ status: 'PROCESSED' });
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

      await worker.extract(DOCUMENT_ID);

      expect(order).toEqual(['write:PROCESSING', 'read', 'write:PROCESSED']);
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
