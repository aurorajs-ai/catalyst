import { WithSystemContext } from '@aurorajs.dev/core-back';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Interval } from '@nestjs/schedule';
import { SapEventMeshConsumer } from './sap-event-mesh.consumer.js';

/**
 * Scheduled poller that drives SapEventMeshConsumer.pull() in a drain loop.
 *
 * Only active when SAP_EVENT_MESH_URL and SAP_EVENT_MESH_QUEUE are configured;
 * the consumer's pull() already early-returns (false) when they are absent.
 *
 * Drain loop: pulls messages one by one until the queue is empty (pull returns
 * false / HTTP 204), then waits for the next scheduled tick.
 *
 * Resilience: a pull() error is logged and swallowed — it MUST NOT kill the
 * interval. BullMQ retry logic handles job-level failures separately.
 *
 * Env vars:
 *   SAP_EVENT_MESH_POLL_MS — polling interval in milliseconds (default: 5000)
 *   SAP_EVENT_MESH_URL     — enables/disables polling (consumer checks this)
 *   SAP_EVENT_MESH_QUEUE   — enables/disables polling (consumer checks this)
 *   SAP_CONNECTION_ID      — optional non-secret logical label for the SAP system
 *                            (e.g. "PRD-S4"); read once per tick and threaded to
 *                            every pull() call in the batch. Null when unset.
 *
 * ScheduleModule registration: ScheduleModule.forRoot() is already registered
 * in OAuthModule and NorthwindModule (both in the same app). This scheduler relies
 * on the existing global ScheduleModule registration — do NOT double-register
 * forRoot() in SapIntegrationModule. Import ScheduleModule (no forRoot) instead.
 */
@Injectable()
export class SapEventMeshScheduler {
  private readonly logger = new Logger(SapEventMeshScheduler.name);

  constructor(
    private readonly consumer: SapEventMeshConsumer,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Interval-driven drain loop — polls every 5 s by default.
   *
   * The 5000 ms default matches SAP_EVENT_MESH_POLL_MS default. @Interval does
   * not support runtime-configurable values without SchedulerRegistry; a future
   * slice can replace this with addInterval() for dynamic configuration.
   *
   * SAP_CONNECTION_ID is read ONCE per tick (not once per message) so the label
   * is consistent across all messages in a single drain batch.
   */
  @Interval(5000)
  @WithSystemContext('sap-integration.event-mesh-poll')
  async drainQueue(): Promise<void> {
    // Read the logical label once per tick — all messages in this drain share it.
    const connectionId = this.configService.get<string>('SAP_CONNECTION_ID') ?? null;

    let hasMore = true;
    while (hasMore) {
      try {
        hasMore = await this.consumer.pull(connectionId);
      } catch (error) {
        // Log and stop the drain loop for this tick — do NOT kill the interval.
        this.logger.error(
          `[SapEventMeshScheduler] pull() failed: ${String(error)} — will retry on next tick.`,
        );
        hasMore = false;
      }
    }
  }
}
