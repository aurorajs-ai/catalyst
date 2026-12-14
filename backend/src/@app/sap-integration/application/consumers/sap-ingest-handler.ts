import { SapIntegrationCreateSapEventLogService } from '@app/sap-integration/sap-event-log/index.js';
import { RequestContext, uuid } from '@aurorajs.dev/core-back';
import type { SapEvent } from '@bridges/sap-integration/sap-event/index.js';
import { SAP_SYNC_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

/**
 * Parsed and validated CloudEvents 1.0 envelope.
 * Mirrors the required attributes for SAP Event Mesh notification-only events.
 */
interface CloudEventEnvelope {
  id: string;
  type: string;
  time: string;
  source: string;
  data: Record<string, unknown>;
}

/**
 * Narrow check: is the ConflictException coming from a UNIQUE constraint violation
 * on a non-PK field (i.e. eventId)?
 *
 * core-back emits two kinds of ConflictException:
 *   A) duplicate PK  → plain string message
 *   B) UniqueConstraintError on any field → { translation: 'Errors.UniqueConstraint', params: { field, value } }
 *
 * Only type B can be the eventId unique violation. Type A (PK conflict) is a
 * programming error that should propagate — the handler always generates a fresh
 * UUID for the PK, so A should never occur in practice, but we must not swallow it.
 */
function isUniqueConstraintConflict(error: unknown): error is ConflictException {
  if (!(error instanceof ConflictException)) {
    return false;
  }
  const response = error.getResponse();
  if (typeof response !== 'object' || response === null) {
    return false;
  }
  return (response as Record<string, unknown>)['translation'] === 'Errors.UniqueConstraint';
}

/**
 * Validates a raw message as a CloudEvents 1.0 envelope.
 * Returns the parsed envelope or null when validation fails.
 */
function parseCloudEvent(raw: unknown): CloudEventEnvelope | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const msg = raw as Record<string, unknown>;

  if (msg['specversion'] !== '1.0') {
    return null;
  }

  const id = msg['id'];
  const type = msg['type'];
  const time = msg['time'];
  const source = msg['source'];
  const data = msg['data'];

  if (
    typeof id !== 'string' ||
    id === '' ||
    typeof type !== 'string' ||
    type === '' ||
    typeof time !== 'string' ||
    time === '' ||
    typeof source !== 'string' ||
    source === ''
  ) {
    return null;
  }

  return {
    id,
    type,
    time,
    source,
    data:
      data !== null && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : {},
  };
}

/**
 * Composite handler for the SAP Event Mesh ingestion flow (D11 / HR-FLOWS-001).
 *
 * Responsibilities (per spec sap-event-ingestion):
 *  1. Parse the CloudEvents 1.0 envelope — invalid → log + discard (never throw).
 *  2. Persist to SapEventLog with status=RECEIVED, append-only, BEFORE enqueuing.
 *  3. Dedup by UNIQUE(eventId): a ConflictException with translation=Errors.UniqueConstraint
 *     means the event was already seen — ack without re-inserting or re-enqueueing.
 *  4. On successful persist → enqueue a SapEvent job to BullMQ (sap-sync queue),
 *     stamping connectionId onto the job payload so the worker can thread it through.
 *  5. Any other persistence error propagates so the message is NOT acked.
 *
 * Transport-agnostic: the SapEventMeshConsumer calls `ingest()` with the raw
 * message body — no dispatch logic lives in the transport (HR-FLOWS-001).
 */
@Injectable()
export class SapIngestHandler {
  private readonly logger = new Logger(SapIngestHandler.name);

  constructor(
    private readonly createEventLogService: SapIntegrationCreateSapEventLogService,
    @InjectQueue(SAP_SYNC_QUEUE) private readonly sapSyncQueue: Queue,
  ) {}

  /**
   * Main entry-point called by the transport (SapEventMeshConsumer).
   *
   * @param raw       — raw message body from the Event Mesh poll
   * @param connectionId — resolved active connection id (or null); stamped onto the
   *                       BullMQ job payload so the worker can thread it to SyncState.
   *
   * Returns void on success (ack) or on a graceful discard (invalid envelope / duplicate).
   * Throws on unexpected persistence errors so the transport does NOT ack.
   */
  async ingest(raw: unknown, connectionId: string | null = null): Promise<void> {
    // --- Step 1: validate CloudEvents envelope ---
    const event = parseCloudEvent(raw);
    if (event === null) {
      this.logger.warn(
        `[SapIngestHandler] Discarding message: invalid CloudEvents 1.0 envelope. ` +
          `raw=${JSON.stringify(raw)?.slice(0, 200)}`,
      );
      return; // ack without processing — do NOT throw
    }

    // --- Step 2: persist to EventLog (append-only, BEFORE enqueue) ---
    try {
      await this.createEventLogService.main({
        id: uuid(),
        eventId: event.id,
        type: event.type,
        time: event.time,
        source: event.source,
        payload: event.data,
        status: 'RECEIVED' as const,
        attempts: 0,
        connectionId: connectionId ?? null,
      } as Parameters<SapIntegrationCreateSapEventLogService['main']>[0]);
    } catch (error) {
      // --- Step 3: dedup — unique-constraint violation means the event was already persisted ---
      if (isUniqueConstraintConflict(error)) {
        this.logger.log(
          `[SapIngestHandler] Duplicate eventId="${event.id}" — discarding without re-enqueue.`,
        );
        return; // ack without enqueueing
      }

      // Any other error (DB down, network partition, …) propagates so the transport
      // does NOT ack the message and SAP Event Mesh will redeliver it.
      throw error;
    }

    // --- Step 4: enqueue a BullMQ job AFTER successful persist ---
    // connectionId is stamped onto the job payload (NOT the CloudEvents SapEvent
    // contract type) so the worker can thread it to SyncState without mutating
    // the canonical event envelope.
    const sapEvent: SapEvent = {
      id: event.id,
      type: event.type,
      time: event.time,
      source: event.source,
      data: event.data,
    };

    await this.sapSyncQueue.add(
      'process',
      RequestContext.toJobData({ event: sapEvent, connectionId }),
    );

    this.logger.log(
      `[SapIngestHandler] Event eventId="${event.id}" type="${event.type}" persisted and enqueued.`,
    );
  }
}
