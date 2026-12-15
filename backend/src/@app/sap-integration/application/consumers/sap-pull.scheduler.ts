import { SapIntegrationGetSapPullSourcesService } from '@app/sap-integration/sap-pull-source/index.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import { SAP_PULL_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Queue } from 'bullmq';

const SCHEDULER_PREFIX = 'sap-pull:';
const JOB_NAME = 'sap-pull-extract';

/**
 * Keeps the BullMQ job schedulers of the `sap-pull` queue equal to the active source rows
 * (design D18). Reconciling the whole set instead of reading the event payload covers bulk
 * updates and deletes with one code path.
 *
 * The extractor writes the watermark through the generated service, which emits nothing, so a
 * cycle never re-triggers this reconcile.
 */
@Injectable()
export class SapPullScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(SapPullScheduler.name);

  constructor(
    @InjectQueue(SAP_PULL_QUEUE) private readonly queue: Queue,
    private readonly getSources: SapIntegrationGetSapPullSourcesService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.reconcile();
  }

  // One decorator per event: EventEmitter2 joins an array into a single event name ("a,b").
  @OnEvent('sapIntegration.sapPullSource.created')
  @OnEvent('sapIntegration.sapPullSource.updated')
  @OnEvent('sapIntegration.sapPullSource.upserted')
  @OnEvent('sapIntegration.sapPullSource.deleted')
  async onSourceChanged(): Promise<void> {
    await this.reconcile();
  }

  async reconcile(): Promise<void> {
    const sources = await this.getSources.main({ where: { isActive: { eq: true } } });
    const wanted = new Set<string>();

    for (const source of sources) {
      // BullMQ throws on `every: 0`, which would fail the whole reconcile and the boot with it.
      if (!Number.isInteger(source.intervalMinutes) || source.intervalMinutes < 1) {
        this.logger.error(
          `Pull source "${source.businessObjectCode}" (${source.id}) has intervalMinutes ` +
            `${source.intervalMinutes}, which is not a positive integer — no job scheduled.`,
        );
        continue;
      }

      const id = `${SCHEDULER_PREFIX}${source.id}`;
      wanted.add(id);
      await this.queue.upsertJobScheduler(
        id,
        { every: source.intervalMinutes * 60_000 },
        {
          name: JOB_NAME,
          // The template is copied by every run: it declares the system actor instead of capturing
          // the context of whoever saved the source (reconcile also runs from `@OnEvent`).
          data: RequestContext.toScheduledJobData(
            { sourceId: source.id },
            'sap-integration.sap-pull',
          ),
        },
      );
    }

    const existing = await this.queue.getJobSchedulers();
    for (const scheduler of existing) {
      const id = scheduler.id ?? scheduler.key;
      if (id.startsWith(SCHEDULER_PREFIX) && !wanted.has(id)) {
        await this.queue.removeJobScheduler(id);
      }
    }

    this.logger.log(`Reconciled ${wanted.size} sap-pull job scheduler(s).`);
  }
}
