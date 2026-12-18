import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import type { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { SAP_HTTP_MONITOR_DECLARATION } from '../../infrastructure/sap-http-monitor.declaration.js';
import { SapIngestHandler } from './sap-ingest-handler.js';

/**
 * Pull transport for the SAP Event Mesh ingestion flow (D2 / D11 / HR-FLOWS-001).
 *
 * This class is the transport boundary: it polls SAP Event Mesh via the REST
 * messaging API and delegates each message to SapIngestHandler as the single
 * destination. No dispatch logic lives here — the handler owns every business
 * decision (HR-FLOWS-001).
 *
 * SAP Event Mesh REST messaging API used for consumption:
 *   GET <SAP_EVENT_MESH_URL>/messagingrest/v1/queues/<queue>/messages/consumption
 *
 * A 200 response carries a CloudEvents 1.0 JSON body.
 * A 204 response means the queue is empty.
 *
 * connectionId sourcing (D3):
 *   The connectionId is an optional non-secret logical label that identifies
 *   the SAP system (e.g. "PRD-S4"). It is read once from the optional env var
 *   SAP_CONNECTION_ID via ConfigService. When unset, connectionId is null —
 *   the EventLog column is nullable and the monitoring filter degrades
 *   gracefully. There is no DB lookup; the SapConnection aggregate no longer
 *   exists.
 *
 * Wire seam: the exact OAuth2 flow for Event Mesh (separate from OData) is an
 * external precondition (design Open Questions). The token is read from
 * SAP_EVENT_MESH_TOKEN for slice 1 — replaceable when the live broker is wired.
 *
 * Required env vars:
 *   SAP_EVENT_MESH_URL    — Base URL of the Event Mesh service instance
 *   SAP_EVENT_MESH_QUEUE  — Name of the provisioned queue to poll
 *   SAP_EVENT_MESH_TOKEN  — Bearer token (OAuth2 token endpoint TBD per broker config)
 *
 * Optional env vars:
 *   SAP_CONNECTION_ID     — Non-secret logical label for the SAP system (e.g. "PRD-S4");
 *                           stamped onto EventLog/SyncState rows for monitoring purposes.
 *                           Null when unset.
 */

interface SapEventMeshMessageResponse {
  /** Raw parsed body of the message; expected to be a CloudEvents 1.0 object. */
  body: unknown;
  /** Message acknowledgement token returned in the x-message-id header. */
  messageId: string | undefined;
}

@Injectable()
export class SapEventMeshConsumer {
  private readonly logger = new Logger(SapEventMeshConsumer.name);
  private readonly meshUrl: string | undefined;
  private readonly queueName: string | undefined;

  private readonly httpService: HttpService;

  constructor(
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
    private readonly configService: ConfigService,
    private readonly ingestHandler: SapIngestHandler,
  ) {
    this.httpService = httpMonitor.createHttpService(SAP_HTTP_MONITOR_DECLARATION);
    this.meshUrl = this.configService.get<string>('SAP_EVENT_MESH_URL');
    this.queueName = this.configService.get<string>('SAP_EVENT_MESH_QUEUE');
  }

  /**
   * Pull one message from the SAP Event Mesh queue and feed it to the composite handler.
   *
   * Returns true when a message was received and processed (or gracefully discarded),
   * false when the queue was empty (HTTP 204).
   *
   * Throws on network / auth errors so callers can decide on retry policy.
   *
   * @param connectionId Optional logical label to stamp onto the EventLog row and
   *   SyncState. When supplied by the scheduler (read once per drain tick from
   *   SAP_CONNECTION_ID), it is threaded directly. When absent (undefined), reads
   *   SAP_CONNECTION_ID from ConfigService and falls back to null when unset.
   *   Pass explicit null to suppress the config lookup (e.g. when you know it is unset).
   */
  async pull(connectionId?: string | null): Promise<boolean> {
    if (!this.meshUrl || !this.queueName) {
      this.logger.warn(
        '[SapEventMeshConsumer] SAP_EVENT_MESH_URL or SAP_EVENT_MESH_QUEUE not configured — skipping pull.',
      );
      return false;
    }

    const token = this.configService.get<string>('SAP_EVENT_MESH_TOKEN');
    const pollUrl = `${this.meshUrl}/messagingrest/v1/queues/${encodeURIComponent(this.queueName)}/messages/consumption`;

    let message: SapEventMeshMessageResponse;

    try {
      const response = await firstValueFrom(
        this.httpService.get<unknown>(pollUrl, {
          headers: {
            Authorization: `Bearer ${token ?? ''}`,
            Accept: 'application/json',
          },
          validateStatus: (status) => status === 200 || status === 204,
        }),
      );

      if (response.status === 204) {
        return false;
      }

      message = {
        body: response.data,
        messageId: response.headers['x-message-id'] as string | undefined,
      };
    } catch (error) {
      this.logger.error(
        `[SapEventMeshConsumer] Failed to poll queue "${this.queueName}": ${String(error)}`,
      );
      throw error;
    }

    // Use the pre-resolved connectionId from the drain-tick caller when available,
    // otherwise read from env (standalone / test path). Explicit null short-circuits.
    const resolvedConnectionId =
      connectionId !== undefined
        ? connectionId
        : (this.configService.get<string>('SAP_CONNECTION_ID') ?? null);

    await this.consume(message, resolvedConnectionId);
    return true;
  }

  /**
   * Acknowledge a successfully processed message by POSTing to the Event Mesh
   * acknowledgement endpoint.
   *
   * Per SAP REST Messaging API:
   *   POST <base>/messagingrest/v1/queues/<queue>/messages/<messageId>/acknowledgement
   *
   * Only called after ingest() succeeds. If messageId is absent (should not happen
   * in practice), logs a warning and skips — the message will redeliver.
   */
  async acknowledge(messageId: string): Promise<void> {
    if (!this.meshUrl || !this.queueName) {
      return;
    }

    const token = this.configService.get<string>('SAP_EVENT_MESH_TOKEN');
    const ackUrl = `${this.meshUrl}/messagingrest/v1/queues/${encodeURIComponent(this.queueName)}/messages/${encodeURIComponent(messageId)}/acknowledgement`;

    try {
      await firstValueFrom(
        this.httpService.post(ackUrl, null, {
          headers: {
            Authorization: `Bearer ${token ?? ''}`,
          },
        }),
      );
      this.logger.debug(`[SapEventMeshConsumer] Acknowledged message messageId="${messageId}"`);
    } catch (error) {
      // Ack failure means the message will be redelivered — log but do not rethrow.
      // The ingest handler's idempotency (UNIQUE eventId) handles the duplicate.
      this.logger.error(
        `[SapEventMeshConsumer] Failed to acknowledge messageId="${messageId}": ${String(error)}`,
      );
    }
  }

  /**
   * Feed a single raw Event Mesh message to the composite ingest handler,
   * then acknowledge it on success.
   *
   * Ack contract:
   *  - ingest() succeeds → ack the message.
   *  - ingest() throws   → do NOT ack; message will redeliver (SAP Event Mesh at-least-once).
   */
  async consume(
    message: SapEventMeshMessageResponse,
    connectionId: string | null = null,
  ): Promise<void> {
    this.logger.debug(
      `[SapEventMeshConsumer] Processing message messageId="${message.messageId ?? 'unknown'}"`,
    );

    // Composite handler owns ALL business logic — transport only parses and delegates.
    await this.ingestHandler.ingest(message.body, connectionId);

    // Ack AFTER successful ingest. If ingest() threw above, this line is never reached.
    if (message.messageId) {
      await this.acknowledge(message.messageId);
    } else {
      this.logger.warn(
        '[SapEventMeshConsumer] No x-message-id header — cannot ack; message will redeliver.',
      );
    }
  }
}
