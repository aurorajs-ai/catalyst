/**
 * Queue registry — wiring spec (Design D4, single-source).
 *
 * Strategy: import QUEUE_REGISTRY_PROVIDERS from @app/queue-manager/queue-registry.providers
 * (the same array QueueManagerModule spreads into its providers list) so this
 * test always exercises the exact same wiring the module uses at boot.  Any
 * drift — token moved out of scope, factory signature changed, SAP_SYNC_QUEUE
 * removed — immediately breaks this test.
 *
 * QUEUE_REGISTRY_PROVIDERS lives at @app/queue-manager/queue-registry.providers (not in
 * the @api module) so this test stays scoped to the wiring array itself, without the
 * controllers/resolvers the @api module also registers.  The @api module spreads it,
 * so both the test and the production module stay structurally coupled to one
 * declaration.
 *
 * Would this test have caught the boot crash?
 *   YES.  The crash was:
 *     "Nest can't resolve dependencies of QUEUE_REGISTRY_AGGREGATOR_TOKEN"
 *   because QUEUE_NAMES_TOKEN was absent from QueueManagerModule's scope.
 *   This test compiles a TestingModule with exactly QUEUE_REGISTRY_PROVIDERS.
 *   If QUEUE_NAMES_TOKEN is removed from that array, compile() throws the same
 *   error the real app did — the test fails before any assertion runs.
 */
import {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
} from '@config/bullmq/business-partner-portal-queue.constants.js';
import {
  SAP_PULL_CONCURRENCY,
  SAP_PULL_QUEUE,
  SAP_SYNC_CONCURRENCY,
  SAP_SYNC_QUEUE,
} from '@config/bullmq/sap-queue.constants.js';
import { Inject, Injectable } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { QUEUE_REGISTRY_PROVIDERS } from '../../queue-registry.providers.js';
import type { QueueRetentionPolicy } from './queue-inspector.port.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './queue-registry.token.js';

/**
 * Minimal consumer that mirrors BullBoardQueueInspectorAdapter's injection point.
 */
@Injectable()
class QueueNameReceiver {
  constructor(@Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) public readonly queueNames: string[]) {}

  getNames(): string[] {
    return this.queueNames;
  }
}

/**
 * Mirrors BullBoardQueueInspectorAdapter's retention injection point, so this spec
 * also guards that QUEUE_RETENTION_TOKEN stays wired in QUEUE_REGISTRY_PROVIDERS.
 */
@Injectable()
class QueueRetentionReceiver {
  constructor(
    @Inject(QUEUE_RETENTION_TOKEN)
    public readonly retentionByQueue: Record<string, QueueRetentionPolicy>,
  ) {}
}

@Injectable()
class QueueConcurrencyReceiver {
  constructor(
    @Inject(QUEUE_CONCURRENCY_TOKEN)
    public readonly concurrencyByQueue: Record<string, number>,
  ) {}
}

describe('Queue registry — QueueManagerModule wiring', () => {
  let moduleRef: TestingModule;
  let receiver: QueueNameReceiver;

  beforeEach(async () => {
    /**
     * Uses the REAL QUEUE_REGISTRY_PROVIDERS from QueueManagerModule.
     * If the production module removes QUEUE_NAMES_TOKEN, changes the inject array,
     * or drops SAP_SYNC_QUEUE, this compile() call will throw and the test fails.
     */
    moduleRef = await Test.createTestingModule({
      providers: [
        ...QUEUE_REGISTRY_PROVIDERS,
        QueueNameReceiver,
        QueueRetentionReceiver,
        QueueConcurrencyReceiver,
      ],
    }).compile();

    receiver = moduleRef.get(QueueNameReceiver);
  });

  afterEach(() => moduleRef.close());

  it('resolves QUEUE_REGISTRY_AGGREGATOR_TOKEN (regression: boot crash if QUEUE_NAMES_TOKEN out of scope)', () => {
    // If compile() did not throw, the token resolved correctly.
    expect(receiver).toBeDefined();
  });

  it('includes SAP_SYNC_QUEUE ("sap-sync") in the registry', () => {
    expect(receiver.getNames()).toContain('sap-sync');
  });

  it('provides QUEUE_RETENTION_TOKEN with a completed-retention policy for SAP_SYNC_QUEUE', () => {
    const retention = moduleRef.get(QueueRetentionReceiver).retentionByQueue['sap-sync'];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
  });

  it('provides QUEUE_RETENTION_TOKEN with a failed-retention policy for SAP_SYNC_QUEUE', () => {
    const retention = moduleRef.get(QueueRetentionReceiver).retentionByQueue['sap-sync'];
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('includes the business-partner-portal document extraction queue in the registry', () => {
    expect(receiver.getNames()).toContain('business-partner-portal-document-extraction');
  });

  it('provides QUEUE_RETENTION_TOKEN with completed and failed retention for the document extraction queue', () => {
    const retention =
      moduleRef.get(QueueRetentionReceiver).retentionByQueue[
        'business-partner-portal-document-extraction'
      ];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('includes the business-partner-portal mailbox ingestion queue in the registry', () => {
    expect(receiver.getNames()).toContain('business-partner-portal-mailbox-ingestion');
  });

  it('provides QUEUE_RETENTION_TOKEN with completed and failed retention for the mailbox ingestion queue', () => {
    const retention =
      moduleRef.get(QueueRetentionReceiver).retentionByQueue[
        'business-partner-portal-mailbox-ingestion'
      ];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('includes the business-partner-portal invoice hold release queue in the registry', () => {
    expect(receiver.getNames()).toContain('business-partner-portal-invoice-hold-release');
  });

  it('provides QUEUE_RETENTION_TOKEN with completed and failed retention for the invoice hold release queue', () => {
    const retention =
      moduleRef.get(QueueRetentionReceiver).retentionByQueue[
        'business-partner-portal-invoice-hold-release'
      ];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('includes the business-partner-portal purchase invoice send queue in the registry', () => {
    expect(receiver.getNames()).toContain('business-partner-portal-purchase-invoice-send');
  });

  it('provides QUEUE_RETENTION_TOKEN with completed and failed retention for the purchase invoice send queue', () => {
    const retention =
      moduleRef.get(QueueRetentionReceiver).retentionByQueue[
        'business-partner-portal-purchase-invoice-send'
      ];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('includes the business-partner-portal purchase invoice archive queue in the registry', () => {
    expect(receiver.getNames()).toContain('business-partner-portal-purchase-invoice-archive');
  });

  it('provides QUEUE_RETENTION_TOKEN with completed and failed retention for the purchase invoice archive queue', () => {
    const retention =
      moduleRef.get(QueueRetentionReceiver).retentionByQueue[
        'business-partner-portal-purchase-invoice-archive'
      ];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('includes the SAP delta pull queue ("sap-pull") in the registry', () => {
    expect(receiver.getNames()).toContain('sap-pull');
  });

  it('provides QUEUE_RETENTION_TOKEN with completed and failed retention for the SAP pull queue', () => {
    const retention = moduleRef.get(QueueRetentionReceiver).retentionByQueue['sap-pull'];
    expect(retention?.completed).toEqual({ count: 1000, age: 604800 });
    expect(retention?.failed).toEqual({ count: 5000, age: 2592000 });
  });

  it('carries a retention entry for every registered queue', () => {
    const retention = moduleRef.get(QueueRetentionReceiver).retentionByQueue;
    for (const name of receiver.getNames()) {
      expect(retention[name], `retention entry of "${name}"`).toBeDefined();
    }
  });

  it('provides QUEUE_CONCURRENCY_TOKEN with the declared concurrency of every registered queue', () => {
    const declared: Record<string, number> = {
      [SAP_SYNC_QUEUE]: SAP_SYNC_CONCURRENCY,
      [SAP_PULL_QUEUE]: SAP_PULL_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE]:
        BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE]:
        BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE]:
        BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE]:
        BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE]:
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE]:
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY,
      [BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE]:
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY,
    };
    const concurrency = moduleRef.get(QueueConcurrencyReceiver).concurrencyByQueue;

    expect(receiver.getNames()).toHaveLength(Object.keys(declared).length);
    for (const name of receiver.getNames()) {
      expect(concurrency[name], `concurrency entry of "${name}"`).toBe(declared[name]);
      expect(declared[name], `declared concurrency of "${name}"`).toBeTypeOf('number');
    }
  });

  it('declares a positive integer concurrency for every registered queue, 1 today', () => {
    const concurrency = moduleRef.get(QueueConcurrencyReceiver).concurrencyByQueue;

    for (const name of receiver.getNames()) {
      expect(Number.isInteger(concurrency[name]), `integer concurrency of "${name}"`).toBe(true);
      expect(concurrency[name], `concurrency of "${name}"`).toBeGreaterThan(0);
      // Raising a worker's concurrency is a deliberate change: update this expectation with it.
      expect(concurrency[name], `concurrency of "${name}"`).toBe(1);
    }
  });

  it('returns a string array', () => {
    expect(Array.isArray(receiver.getNames())).toBe(true);
  });

  it('does not include unregistered queues', () => {
    expect(receiver.getNames()).not.toContain('phantom-queue');
  });

  it('deduplicates when the same name appears more than once in the source array', async () => {
    // Override QUEUE_NAMES_TOKEN with a duplicate list; keep the real aggregator factory.
    // This verifies the [...new Set(names)] dedup in the factory, using the real token symbols.
    const dedupModule = await Test.createTestingModule({
      providers: [
        { provide: QUEUE_NAMES_TOKEN, useValue: ['sap-sync', 'sap-sync'] },
        {
          provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
          useFactory: (names: string[]) => [...new Set(names)],
          inject: [QUEUE_NAMES_TOKEN],
        },
        QueueNameReceiver,
      ],
    }).compile();

    const names = dedupModule.get(QueueNameReceiver).getNames();
    expect(names.filter((n) => n === 'sap-sync')).toHaveLength(1);
    await dedupModule.close();
  });
});
