import { RequestContext } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
} from '@config/bullmq/index.js';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';

import { BusinessPartnerPortalMailboxIngestionService } from './business-partner-portal-mailbox-ingestion.service.js';
import type {
  BusinessPartnerPortalMailboxIngestionJobPayload,
  BusinessPartnerPortalMailboxIngestionOutcome,
} from './business-partner-portal-mailbox-ingestion.types.js';

/**
 * Consumer of the mailbox ingestion queue: each job ingests ONE legal entity, so a failure (or a
 * credential problem) of one mailbox never touches the jobs of the others.
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY,
})
export class BusinessPartnerPortalMailboxIngestionWorker extends WorkerHost {
  constructor(private readonly ingestionService: BusinessPartnerPortalMailboxIngestionService) {
    super();
  }

  async process(
    job: Job<BusinessPartnerPortalMailboxIngestionJobPayload>,
  ): Promise<BusinessPartnerPortalMailboxIngestionOutcome> {
    return RequestContext.runFromJob(job.data, async () => {
      return this.ingestionService.ingest(job.data.legalEntityId);
    });
  }
}
