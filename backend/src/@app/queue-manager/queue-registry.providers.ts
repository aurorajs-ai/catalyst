/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that wires
 * QUEUE_NAMES_TOKEN (value: [SAP_SYNC_QUEUE]) and QUEUE_REGISTRY_AGGREGATOR_TOKEN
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
 * The spec imports from this path directly (not from the @api module chain) to
 * avoid pulling in @aurora/decorators → jwks-rsa (ESM) which crashes ts-jest.
 */
import {
  BILLING_CUSTOMER_QUEUE,
  BILLING_CYCLE_QUEUE,
  BILLING_INVOICE_QUEUE,
  BILLING_PDF_QUEUE,
  BILLING_QUEUE_COMPLETED_RETENTION,
  BILLING_QUEUE_FAILED_RETENTION,
  BILLING_REMITTANCE_QUEUE,
  BILLING_SYNC_QUEUE,
} from '@config/bullmq/billing-queue.constants';
import {
  SAP_SYNC_COMPLETED_RETENTION,
  SAP_SYNC_FAILED_RETENTION,
  SAP_SYNC_QUEUE,
} from '@config/bullmq/sap-queue.constants';
import { Provider } from '@nestjs/common';
import type { QueueRetentionPolicy } from './domain/ports';
import {
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports';

const BILLING_QUEUE_NAMES = [
  BILLING_SYNC_QUEUE,
  BILLING_CYCLE_QUEUE,
  BILLING_CUSTOMER_QUEUE,
  BILLING_INVOICE_QUEUE,
  BILLING_PDF_QUEUE,
  BILLING_REMITTANCE_QUEUE,
];

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [SAP_SYNC_QUEUE, ...BILLING_QUEUE_NAMES] },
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
      ...Object.fromEntries(
        BILLING_QUEUE_NAMES.map((name) => [
          name,
          { completed: BILLING_QUEUE_COMPLETED_RETENTION, failed: BILLING_QUEUE_FAILED_RETENTION },
        ]),
      ),
    } satisfies Record<string, QueueRetentionPolicy>,
  },
];
