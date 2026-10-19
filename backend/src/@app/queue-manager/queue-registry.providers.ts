/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that wires
 * QUEUE_NAMES_TOKEN (value: every registered queue name) and QUEUE_REGISTRY_AGGREGATOR_TOKEN
 * (factory: deduped string[]).
 *
 * Also provides QUEUE_RETENTION_TOKEN: a Record<string, QueueRetentionPolicy>
 * mapping each queue name to its configured retention policy. This token is
 * additive — it does NOT change QUEUE_NAMES_TOKEN / QUEUE_REGISTRY_AGGREGATOR_TOKEN.
 *
 * Lives at application level (@app/queue-manager/) rather than inside domain/ports/
 * so that the domain layer stays framework-agnostic (no NestJS Provider or @config/bullmq
 * imports in domain code).
 *
 * Both QueueManagerModule and the registry spec import from here so a single
 * declaration keeps them structurally coupled: any change to the wiring breaks
 * both the module (runtime) and the spec (compile-time) at the same time.
 *
 * The spec imports from this path directly (not from the @api module chain) to stay
 * scoped to the wiring array itself, without the controllers/resolvers the @api
 * module also registers.
 */
import {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
} from '@config/bullmq/business-partner-portal-queue.constants.js';
import {
  SAP_PULL_COMPLETED_RETENTION,
  SAP_PULL_FAILED_RETENTION,
  SAP_PULL_QUEUE,
  SAP_SYNC_COMPLETED_RETENTION,
  SAP_SYNC_FAILED_RETENTION,
  SAP_SYNC_QUEUE,
} from '@config/bullmq/sap-queue.constants.js';
import { Provider } from '@nestjs/common';

import type { QueueRetentionPolicy } from './domain/ports/index.js';
import {
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports/index.js';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  {
    provide: QUEUE_NAMES_TOKEN,
    useValue: [
      SAP_SYNC_QUEUE,
      SAP_PULL_QUEUE,
      BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
      BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
      BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
    ],
  },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
  {
    provide: QUEUE_RETENTION_TOKEN,
    useValue: {
      [SAP_SYNC_QUEUE]: {
        completed: SAP_SYNC_COMPLETED_RETENTION,
        failed: SAP_SYNC_FAILED_RETENTION,
      },
      [SAP_PULL_QUEUE]: {
        completed: SAP_PULL_COMPLETED_RETENTION,
        failed: SAP_PULL_FAILED_RETENTION,
      },
      [BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE]: {
        completed: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
        failed: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
      },
      [BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE]: {
        completed: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION,
        failed: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION,
      },
      [BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE]: {
        completed: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION,
        failed: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION,
      },
      [BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE]: {
        completed: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION,
        failed: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION,
      },
    } satisfies Record<string, QueueRetentionPolicy>,
  },
];
