import {
  SapIntegrationSapPullRecordStatusEnum,
  SapIntegrationSapSyncErrorStageEnum,
  type SapIntegrationSapPullSource,
} from '@api/graphql.js';
import { SapClient } from '@app/sap-integration/infrastructure/services/index.js';
import {
  SapIntegrationCreateSapPullRecordsService,
  sapIntegrationSapPullRecordTable,
} from '@app/sap-integration/sap-pull-record/index.js';
import {
  SapIntegrationFindSapPullSourceByIdService,
  SapIntegrationUpdateSapPullSourceByIdService,
} from '@app/sap-integration/sap-pull-source/index.js';
import { DRIZZLE_CONNECTION, uuid, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq, lt } from 'drizzle-orm';
import {
  SapPullStageError,
  buildDeltaFilter,
  deltaOrderBy,
  readPassPosition,
  subtractOverlap,
  type SapPullPass,
  type SapPullPosition,
  type SapPullTimestamp,
} from './sap-pull-delta.js';
import { SyncStateService } from './sync-state.service.js';

const splitList = (value: string | null | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

/** Runs `step`; whatever it throws leaves as a `SapPullStageError` tagged with `stage`. */
async function tagged<T>(
  stage: SapIntegrationSapSyncErrorStageEnum,
  what: string,
  step: () => Promise<T>,
): Promise<T> {
  try {
    return await step();
  } catch (error) {
    if (error instanceof SapPullStageError) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    throw new SapPullStageError(stage, `${what}: ${reason}`, { cause: error });
  }
}

/**
 * One extraction cycle of a pull source (design D15/D16). Everything it needs to know about
 * the SAP entity comes from the source row; it stores records and moves the watermark through
 * the generated services, never through handlers, so no `sapPullSource.updated` event fires.
 *
 * The Event Mesh path is out of reach on purpose: no event log, no projector.
 */
@Injectable()
export class SapPullExtractorService {
  private readonly logger = new Logger(SapPullExtractorService.name);

  constructor(
    private readonly sap: SapClient,
    private readonly findSourceById: SapIntegrationFindSapPullSourceByIdService,
    private readonly updateSourceById: SapIntegrationUpdateSapPullSourceByIdService,
    private readonly createRecords: SapIntegrationCreateSapPullRecordsService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly syncState: SyncStateService,
    private readonly configService: ConfigService,
  ) {}

  /** Throws a `SapPullStageError` on any failure; rows already stored stay `PENDING`. */
  async extract(sourceId: string): Promise<void> {
    const source = await this.findSourceById.main(sourceId);

    if (!source || !source.isActive) {
      this.logger.warn(`Pull source "${sourceId}" is missing or inactive — nothing to extract.`);
      return;
    }

    const connectionId = this.configService.get<string>('SAP_CONNECTION_ID') ?? null;
    // The YAML cannot declare a lower bound, and a page size below 1 never ends a pass.
    if (!Number.isInteger(source.pageSize) || source.pageSize < 1) {
      throw new SapPullStageError(
        SapIntegrationSapSyncErrorStageEnum.PROJECT,
        `Pull source "${source.businessObjectCode}": pageSize must be a positive integer, got ${source.pageSize}`,
      );
    }
    const cutoffA = this.passCutoff(source, 'watermarkDate', 'watermarkTime');
    const cutoffB = this.passCutoff(source, 'creationWatermarkDate', 'creationWatermarkTime');

    const lastA = await this.runPass(source, 'A', cutoffA);
    const lastB = await this.runPass(source, 'B', cutoffB);

    // One watermark per pass, each from its own last record, written together after the whole
    // batch: a single shared one would skip what pass A misses while a long pass B runs.
    if (lastA !== null || lastB !== null) {
      await tagged(
        SapIntegrationSapSyncErrorStageEnum.PROJECT,
        `Writing the watermark of "${source.businessObjectCode}"`,
        () =>
          this.updateSourceById.main({
            id: source.id,
            ...(lastA !== null && { watermarkDate: lastA.date, watermarkTime: lastA.time }),
            ...(lastB !== null && {
              creationWatermarkDate: lastB.date,
              creationWatermarkTime: lastB.time,
            }),
          }),
      );
    }

    await this.syncState.updateSyncState(connectionId, source.businessObjectCode, true);
    await this.purgeProcessed(source);
  }

  /**
   * Lower bound of a pass's first page: its watermark minus the overlap, or `null` (a full
   * load of that pass) when it has none. A half-set pair fails instead of guessing.
   */
  private passCutoff(
    source: SapIntegrationSapPullSource,
    dateProperty: 'watermarkDate' | 'creationWatermarkDate',
    timeProperty: 'watermarkTime' | 'creationWatermarkTime',
  ): SapPullTimestamp | null {
    const date = source[dateProperty];
    const time = source[timeProperty];

    if (Boolean(date) !== Boolean(time)) {
      const empty = date ? timeProperty : dateProperty;
      throw new SapPullStageError(
        SapIntegrationSapSyncErrorStageEnum.PROJECT,
        `Pull source "${source.businessObjectCode}": "${empty}" is empty while the other half of ` +
          `${dateProperty}/${timeProperty} is set`,
      );
    }

    return date && time ? subtractOverlap(date, time, source.overlapSeconds) : null;
  }

  /** Reads and stores one pass page by page; returns the position of its last record. */
  private async runPass(
    source: SapIntegrationSapPullSource,
    pass: SapPullPass,
    cutoff: SapPullTimestamp | null,
  ): Promise<SapPullPosition | null> {
    const select = this.widenedSelect(source);
    const expand = splitList(source.expand);
    let after: SapPullPosition | null = null;

    while (true) {
      const page = (await tagged(
        SapIntegrationSapSyncErrorStageEnum.FETCH,
        `Reading pass ${pass} of "${source.businessObjectCode}"`,
        () =>
          this.sap.fetchCollection({
            service: source.service,
            entitySet: source.entitySet,
            filter: buildDeltaFilter(source, pass, cutoff, after),
            orderBy: deltaOrderBy(source, pass),
            top: source.pageSize,
            odataVersion: 'v2',
            ...(select !== undefined && { select }),
            ...(expand.length > 0 && { expand }),
          }),
      )) as Array<Record<string, unknown>>;

      if (page.length > 0) {
        const positions = page.map((record) => readPassPosition(record, source, pass));
        await this.storePage(source, page, positions);
        after = positions[positions.length - 1];
      }

      if (page.length < source.pageSize) return after;
    }
  }

  /** The cycle cannot place a record without its key and the four date and time fields. */
  private widenedSelect(source: SapIntegrationSapPullSource): string[] | undefined {
    const declared = splitList(source.select);
    if (declared.length === 0) return undefined;

    return [
      ...new Set([
        ...declared,
        source.keyField,
        source.creationDateField,
        source.creationTimeField,
        source.changeDateField,
        source.changeTimeField,
      ]),
    ];
  }

  private storePage(
    source: SapIntegrationSapPullSource,
    page: Array<Record<string, unknown>>,
    positions: SapPullPosition[],
  ): Promise<void> {
    return tagged(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Storing a page of "${source.businessObjectCode}"`,
      () =>
        this.createRecords.main(
          page.map((payload, index) => ({
            id: uuid(),
            businessObjectCode: source.businessObjectCode,
            sapKey: positions[index].key,
            payload,
            status: SapIntegrationSapPullRecordStatusEnum.PENDING,
            attempts: 0,
          })),
        ),
    );
  }

  private purgeProcessed(source: SapIntegrationSapPullSource): Promise<void> {
    const olderThan = new Date(Date.now() - source.retentionDays * 86_400_000).toISOString();

    return tagged(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Purging processed records of "${source.businessObjectCode}"`,
      () =>
        // A plain DELETE: the repository and the generated delete service both run
        // `DELETE ... RETURNING`, which materialises every removed payload in memory.
        // `sap-pull-record` has no auditing, so nothing needs the deleted rows back.
        this.db
          .delete(sapIntegrationSapPullRecordTable)
          .where(
            and(
              eq(sapIntegrationSapPullRecordTable.businessObjectCode, source.businessObjectCode),
              eq(
                sapIntegrationSapPullRecordTable.status,
                SapIntegrationSapPullRecordStatusEnum.PROCESSED,
              ),
              lt(sapIntegrationSapPullRecordTable.processedAt, olderThan),
            ),
          ),
    );
  }
}
