import {
  BusinessPartnerPortalCreateSupplierDocumentInput,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import type { BusinessPartnerPortalSupplierDocumentExtractionJobPayload } from './business-partner-portal-supplier-document-extraction.types.js';

const EXTRACTION_JOB_NAME = 'extract';

/**
 * The document is already persisted when this is thrown: a caller that undoes its own work on
 * failure (the uploads delete the stored file) must not undo it for this error.
 */
export class BusinessPartnerPortalSupplierDocumentEnqueueError extends Error {
  constructor(documentId: string, cause: unknown) {
    super(`Supplier document ${documentId} was persisted but its extraction job was not enqueued`, {
      cause,
    });
    this.name = 'BusinessPartnerPortalSupplierDocumentEnqueueError';
  }
}

/**
 * Single entry point that every reception channel uses to receive a document: it persists the
 * supplier-document and, when it was created UPLOADED, enqueues its extraction job.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-009
 */
@Injectable()
export class BusinessPartnerPortalSupplierDocumentReceptionService {
  constructor(
    private readonly createService: BusinessPartnerPortalCreateSupplierDocumentService,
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
        {
          documentId: payload.id,
        } satisfies BusinessPartnerPortalSupplierDocumentExtractionJobPayload,
        { jobId: payload.id },
      );
    } catch (error) {
      throw new BusinessPartnerPortalSupplierDocumentEnqueueError(payload.id, error);
    }
  }
}
