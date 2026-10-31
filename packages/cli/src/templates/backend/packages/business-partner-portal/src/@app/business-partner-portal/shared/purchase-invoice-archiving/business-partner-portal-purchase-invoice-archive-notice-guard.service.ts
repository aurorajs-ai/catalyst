import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

const NOTICE_KEY_PREFIX = 'bpp:archive-config-notice:';
const NOTICE_WINDOW_SECONDS = 86_400;

// The client BullMQ exposes is driver-agnostic and its `set` has no NX option, so the atomic
// `SET key 1 NX EX <seconds>` is registered as a one-line script on the client of the queue.
const TRY_ACQUIRE_COMMAND = 'bppArchiveNoticeTryAcquire';
const TRY_ACQUIRE_SCRIPT = {
  numberOfKeys: 1,
  lua: "return redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[1]) and 1 or 0",
};

/**
 * Lets the incomplete-legal-entity-configuration notice of the archive go out at most once per legal
 * entity and day. Every invoice of an entity fails with the same configuration error, so without this
 * the contacts of the entity would get one email per invoice. The state is a Redis key with an expiry
 * (`SET key 1 NX EX 86400`, atomic), reached through the connection the archive queue already has. A
 * successful connection test of the entity releases the key, so the next failure notifies again.
 *
 * It fails open: when Redis does not answer the notice is sent (a duplicate beats a missed notice) and
 * the failure is logged.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService.name,
  );

  private readonly definedOn = new WeakSet<object>();

  constructor(
    @InjectQueue(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE)
    private readonly queue: Queue,
  ) {}

  /** `true` when the notice of the legal entity may be sent now (and the next 24 h are reserved). */
  async tryAcquire(legalEntityId: string): Promise<boolean> {
    try {
      const client = await this.queue.getBackend().client;

      if (!this.definedOn.has(client)) {
        client.defineCommand(TRY_ACQUIRE_COMMAND, TRY_ACQUIRE_SCRIPT);
        this.definedOn.add(client);
      }

      const reply = await client.runCommand(TRY_ACQUIRE_COMMAND, [
        this.keyOf(legalEntityId),
        NOTICE_WINDOW_SECONDS,
      ]);

      return reply === 1;
    } catch (error) {
      this.logger.error(
        `The archive notice window of legal entity ${legalEntityId} could not be checked, the notice is sent: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return true;
    }
  }

  /** Forgets the notice of the legal entity, so the next configuration failure notifies again. */
  async release(legalEntityId: string): Promise<void> {
    try {
      const client = await this.queue.getBackend().client;

      await client.del(this.keyOf(legalEntityId));
    } catch (error) {
      this.logger.error(
        `The archive notice window of legal entity ${legalEntityId} could not be released: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private keyOf(legalEntityId: string): string {
    return `${NOTICE_KEY_PREFIX}${legalEntityId}`;
  }
}
