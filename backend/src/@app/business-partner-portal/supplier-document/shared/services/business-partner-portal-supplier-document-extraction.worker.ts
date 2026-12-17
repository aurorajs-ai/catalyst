import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrService,
} from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { businessPartnerPortalAssessExtractionDoubt } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.js';
import { BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '@app/business-partner-portal/shared/purchase-invoice-extraction/index.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.service.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
} from '@bridges/storage-account/file-manager/index.js';
import {
  IToolsCustomFieldDefinitionReader,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
} from '@bridges/tools/custom-field/index.js';
import {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
} from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';

import type { BusinessPartnerPortalSupplierDocumentExtractionJobPayload } from './business-partner-portal-supplier-document-extraction.types.js';

const ERROR_CODE_OCR_FAILED = 'OCR_FAILED';

type ExtractionErrorCode = 'CONFIG_INVALID' | 'DOCUMENT_NOT_FOUND' | 'FILE_MISSING';

/**
 * A failure that retrying cannot fix (invalid configuration, missing document or file): BullMQ
 * fails the job at once instead of burning the remaining attempts.
 */
export class BusinessPartnerPortalSupplierDocumentExtractionError extends UnrecoverableError {
  constructor(
    readonly code: ExtractionErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Extraction job of a received supplier-document: reads the stored file, runs the OCR port (a
 * Claude model, step 1), classifies the document and persists the outcome. The model alone decides
 * NOT_INVOICE (`isInvoice = false`); an invoice is DOUBTFUL only when the doubt check trips (the
 * model asked for review, a key field is missing or the figures do not add up), and INVOICE
 * otherwise. No confidence is read or stored.
 * A document classified INVOICE or DOUBTFUL also gives birth to its purchase invoice, in the same
 * transaction as its outcome; the "purchase invoice extracted" flow runs after that commit.
 * A NOT_INVOICE document only gets its outcome written.
 *
 * The job reads no key-value: the OCR adapter reads the step 1 model on every call and, without
 * one, rejects the request, which fails the job with `CONFIG_INVALID` and no retries. The extra
 * fields the OCR is asked for are the `key`s of the ACTIVE custom field definitions of the invoice
 * header and position, read on every job: the portal names no field, the client's definitions
 * decide. With no definition the list is empty, which is valid.
 *
 * `extract()` and `onWorkerFailed()` are public so tests call them without a BullMQ worker.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-040
 * @rule BR-BPP-SUPPLIER-DOCUMENT-012
 * @rule BR-BPP-SUPPLIER-DOCUMENT-026
 * @rule BR-BPP-SUPPLIER-DOCUMENT-027
 * @rule BR-BPP-SUPPLIER-DOCUMENT-028
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY,
})
export class BusinessPartnerPortalSupplierDocumentExtractionWorker extends WorkerHost {
  private readonly logger = new Logger(BusinessPartnerPortalSupplierDocumentExtractionWorker.name);

  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
    private readonly ocr: BusinessPartnerPortalInvoiceOcrService,
    private readonly invoiceCreator: BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService,
    private readonly invoiceCompletion: BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly customFieldDefinitions: IToolsCustomFieldDefinitionReader,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
  ) {
    super();
  }

  async process(
    job: Job<BusinessPartnerPortalSupplierDocumentExtractionJobPayload>,
  ): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      await this.extract(job.data.documentId);
    });
  }

  async extract(documentId: string): Promise<void> {
    const document = await this.findByIdService.main(documentId);

    if (!document) {
      throw new BusinessPartnerPortalSupplierDocumentExtractionError(
        'DOCUMENT_NOT_FOUND',
        `Supplier document ${documentId} does not exist`,
      );
    }

    // BR-006: only a document waiting for its extraction (UPLOADED) or left mid-way by a previous
    // attempt of this same job (PROCESSING) is extracted; an operator may have moved it meanwhile.
    if (!this.isExtractable(document.status)) {
      this.logger.log(
        `Supplier document ${documentId} is ${document.status} — skipping extraction.`,
      );
      return;
    }

    // BR-BPP-SUPPLIER-DOCUMENT-040: only this pipeline writes ocrData, and only while it is null.
    // A document that already carries one was extracted before, so the job has nothing left to do
    // and must not call the OCR.
    if (document.ocrData !== null && document.ocrData !== undefined) {
      this.logger.log(`Supplier document ${documentId} already has ocrData — skipping extraction.`);
      return;
    }

    const extraFieldNames = await this.readExtraFieldNames();
    const file = this.storedFileOf(document);

    await this.updateByIdService.main({
      id: documentId,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
      sentForProcessingAt: new Date(),
    });

    const { mimetype, ...descriptor } = file;
    const content = await this.fileManager.readFile(descriptor);
    const legalEntityTin = await this.readLegalEntityTin(document.legalEntityId);
    let result;
    try {
      result = await this.ocr.analyze({
        content,
        mediaType: mimetype,
        extraFieldNames,
        legalEntityTin,
      });
    } catch (error) {
      if (error instanceof BusinessPartnerPortalInvoiceOcrInvalidRequestError) {
        throw new BusinessPartnerPortalSupplierDocumentExtractionError(
          'CONFIG_INVALID',
          error.message,
        );
      }
      throw error;
    }

    const doubt = businessPartnerPortalAssessExtractionDoubt(result);
    const { classification, status } = this.classify(
      result.classification.isInvoice,
      doubt.isDoubtful,
    );

    // The OCR can take long: an operator may have rejected or validated the document meanwhile.
    const current = await this.findByIdService.main(documentId);

    if (current?.status !== BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING) {
      this.logger.log(
        `Supplier document ${documentId} is now ${current?.status} — discarding the extraction result.`,
      );
      return;
    }

    const documentOutcome = {
      ocrData: result.rawResponse,
      classification,
      status,
      processedAt: new Date(),
      errorCode: null,
      errorMessage: null,
    };

    if (classification === BusinessPartnerPortalSupplierDocumentClassificationEnum.NOT_INVOICE) {
      await this.updateByIdService.main({ id: documentId, ...documentOutcome });
      return;
    }

    // One transaction writes the outcome, the invoice and the 1:1 link; if it fails nothing is
    // kept and the retry of this job repeats the OCR. The event flow only starts once it committed.
    const invoiceId = await this.invoiceCreator.main({
      documentId,
      legalEntityId: document.legalEntityId ?? null,
      documentOutcome,
      result,
      doubtReasons: doubt.reasons,
    });

    await this.invoiceCompletion.main({
      invoiceId,
      isDoubtful:
        classification === BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL,
      extraFields: result.extraFields,
      configuredExtraFieldNames: extraFieldNames,
    });
  }

  /**
   * Fires on every failed attempt. Records the failure on the document; only an exhausted job
   * (or an unrecoverable error, which BullMQ never retries) moves the document to ERROR.
   * It runs inside a worker event listener, so a failed write is logged, never thrown.
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BusinessPartnerPortalSupplierDocumentExtractionJobPayload> | undefined,
    error: Error,
  ): Promise<void> {
    if (!job?.data?.documentId) {
      this.logger.error(`onWorkerFailed: job has no document id. error=${error.message}`);
      return;
    }

    const exhausted =
      error instanceof UnrecoverableError || job.attemptsMade >= (job.opts?.attempts ?? 1);
    const now = new Date();

    try {
      // The failed hook runs outside any context: restore the job's, as process() does.
      await RequestContext.runFromJob(job.data, async () => {
        // The job may fail after an operator rejected or validated the document: do not overwrite it.
        const document = await this.findByIdService.main(job.data.documentId);

        if (!document || !this.isExtractable(document.status)) {
          this.logger.log(
            `Supplier document ${job.data.documentId} is ${document?.status ?? 'gone'} — not recording the extraction failure.`,
          );
          return;
        }

        await this.updateByIdService.main({
          id: job.data.documentId,
          errorCode:
            error instanceof BusinessPartnerPortalSupplierDocumentExtractionError
              ? error.code
              : ERROR_CODE_OCR_FAILED,
          errorMessage: error.message,
          retryCount: job.attemptsMade,
          lastRetryAt: now,
          ...(exhausted
            ? {
                status: BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
                processedAt: now,
              }
            : {}),
        });
      });
    } catch (writeError) {
      this.logger.error(
        `Could not record the extraction failure of supplier document ${job.data.documentId}: ${(writeError as Error).message}`,
      );
    }
  }

  private isExtractable(status: BusinessPartnerPortalSupplierDocumentStatusEnum): boolean {
    return (
      status === BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED ||
      status === BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING
    );
  }

  private classify(
    isInvoice: boolean,
    isDoubtful: boolean,
  ): {
    classification: BusinessPartnerPortalSupplierDocumentClassificationEnum;
    status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  } {
    if (!isInvoice) {
      return {
        classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.NOT_INVOICE,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.DISCARDED,
      };
    }

    return {
      classification: isDoubtful
        ? BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL
        : BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
    };
  }

  private storedFileOf(document: BusinessPartnerPortalSupplierDocument): {
    filename: string;
    mimetype: string;
    relativePathSegments: string[];
    containerName?: string;
    visibility?: 'public' | 'private';
  } {
    const file = document.file as {
      filename: string;
      mimetype: string;
      relativePathSegments: string[];
      containerName?: string;
      visibility?: 'public' | 'private';
    } | null;

    if (!file) {
      throw new BusinessPartnerPortalSupplierDocumentExtractionError(
        'FILE_MISSING',
        `Supplier document ${document.id} has no stored file`,
      );
    }

    return {
      filename: file.filename,
      mimetype: file.mimetype,
      relativePathSegments: file.relativePathSegments,
      containerName: file.containerName,
      visibility: file.visibility,
    };
  }

  /**
   * Tin of the legal entity the document belongs to, for the OCR to rule it out as the supplier's.
   * Null when the document has no legal entity or it no longer exists: the OCR runs anyway.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-027
   */
  private async readLegalEntityTin(
    legalEntityId: string | null | undefined,
  ): Promise<string | null> {
    if (!legalEntityId) return null;

    const legalEntity = await this.findLegalEntityService.main(legalEntityId);

    return legalEntity?.tin ?? null;
  }

  /**
   * Header definitions first, then position ones, deduplicated: a key defined on both asks the OCR
   * once. A definition created after a job started applies to the next job, not to this one.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-026
   */
  private async readExtraFieldNames(): Promise<string[]> {
    const { HEADER, POSITION } = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;
    const header = await this.customFieldDefinitions.listActiveDefinitions(HEADER);
    const position = await this.customFieldDefinitions.listActiveDefinitions(POSITION);

    return [...new Set([...header, ...position].map((definition) => definition.key))];
  }
}
