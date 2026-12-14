import {
  BusinessPartnerPortalCreateSupplierDocumentInput,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.service.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.js';
import { HandlerMeta, RequestContext } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

import type { BusinessPartnerPortalSupplierDocumentExtractionJobPayload } from './business-partner-portal-supplier-document-extraction.types.js';

const EXTRACTION_JOB_NAME = 'extract';

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * Single entry point that every reception channel uses to receive a document: it persists the
 * supplier-document and, when it was created UPLOADED, enqueues its extraction job. If the enqueue
 * fails the document is deleted again, so a failed reception leaves nothing behind.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-009
 */
@Injectable()
export class BusinessPartnerPortalSupplierDocumentReceptionService {
  private readonly logger = new Logger(BusinessPartnerPortalSupplierDocumentReceptionService.name);

  constructor(
    private readonly createService: BusinessPartnerPortalCreateSupplierDocumentService,
    private readonly deleteService: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
    @InjectQueue(BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE) private readonly queue: Queue,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateSupplierDocumentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.createService.main(payload, handlerMeta);

    // Only a document that already has its file (UPLOADED) has something to extract; a document
    // created without one (PENDING_UPLOAD) or in an advanced status is persisted and left alone.
    if (payload.status !== BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED) {
      return;
    }

    try {
      // jobId = document id: the queue holds at most one live job per document.
      await this.queue.add(
        EXTRACTION_JOB_NAME,
        // Inside the try on purpose: a missing context fails the reception and the compensation
        // below removes the document, exactly as for any other enqueue failure.
        RequestContext.toJobData({
          documentId: payload.id,
        } satisfies BusinessPartnerPortalSupplierDocumentExtractionJobPayload),
        { jobId: payload.id },
      );
    } catch (error) {
      // Compensate: without its job the UPLOADED document would never be extracted. Deleting it
      // makes the whole reception fail, so the client can retry with the same id.
      try {
        await this.deleteService.main(payload.id, undefined, handlerMeta);
      } catch (deleteError) {
        this.logger.error(
          `Supplier document ${payload.id} could not be deleted after its extraction job failed to enqueue. Enqueue error: ${errorMessage(error)}. Delete error: ${errorMessage(deleteError)}`,
        );
      }

      throw error;
    }
  }
}
