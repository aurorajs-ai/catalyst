/**
 * Adapter for the IBusinessPartnerPortalSapPullQueue port, owned by `business-partner-portal`.
 *
 * Reads the rows of the `sap-pull-record` queue by business object code and records the outcome
 * the consumer reports, translating them to the minimal shape of the port (Anti-Corruption Layer).
 *
 * HR-BRIDGES-003, E3: `sap-integration` ships in a package that installs without the portal, so the
 * adapter lives in the consumer's `@bridges/business-partner-portal/` and is registered in
 * BridgesModule.providers. SapIntegrationModule exports only the four services it injects — see
 * catalyst-cross-bounded-context-ports.
 */
import { SapIntegrationSapPullRecordStatusEnum } from '@api/graphql.js';
import {
  SapIntegrationGetSapPullRecordsService,
  SapIntegrationUpdateSapPullRecordByIdService,
  SapIntegrationUpdateSapPullRecordsService,
} from '@app/sap-integration/sap-pull-record/index.js';
import { SapIntegrationFindSapPullSourceService } from '@app/sap-integration/sap-pull-source/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import type {
  BusinessPartnerPortalSapPullRecord,
  IBusinessPartnerPortalSapPullQueue,
} from '@bridges/business-partner-portal/sap-pull/index.js';
import { Injectable } from '@nestjs/common';

const { PENDING, PROCESSED, FAILED } = SapIntegrationSapPullRecordStatusEnum;

@Injectable()
export class SapIntegrationPullQueueAdapter implements IBusinessPartnerPortalSapPullQueue {
  constructor(
    private readonly getRecordsService: SapIntegrationGetSapPullRecordsService,
    private readonly updateRecordService: SapIntegrationUpdateSapPullRecordByIdService,
    private readonly updateRecordsService: SapIntegrationUpdateSapPullRecordsService,
    private readonly findSourceService: SapIntegrationFindSapPullSourceService,
  ) {}

  async findProcessable(businessObjectCode: string): Promise<BusinessPartnerPortalSapPullRecord[]> {
    const source = await this.findSourceService.main({
      where: { businessObjectCode: { eq: businessObjectCode } },
    } satisfies QueryStatement);

    // Without its source there is no `maxAttempts` to bound a retry: only the pending rows count.
    const processable =
      source === null || source === undefined
        ? { status: { eq: PENDING } }
        : {
            or: [
              { status: { eq: PENDING } },
              { and: [{ status: { eq: FAILED } }, { attempts: { lt: source.maxAttempts } }] },
            ],
          };

    const records = await this.getRecordsService.main({
      where: { and: [{ businessObjectCode: { eq: businessObjectCode } }, processable] },
      order: [{ field: 'rowId', dir: 'asc' }],
    } satisfies QueryStatement);

    return records.map(({ id, rowId, businessObjectCode, sapKey, payload, attempts }) => ({
      id,
      rowId,
      businessObjectCode,
      sapKey,
      payload,
      attempts,
    }));
  }

  /**
   * A processed row also retires the older FAILED rows of the same key: they carry a staler
   * version of the object and a later retry would overwrite the newer data.
   */
  async markProcessed(record: BusinessPartnerPortalSapPullRecord): Promise<void> {
    const processedAt = new Date().toISOString();

    await this.updateRecordService.main({
      id: record.id,
      status: PROCESSED,
      errorMessage: null,
      processedAt,
    });

    await this.updateRecordsService.main(
      {
        status: PROCESSED,
        errorMessage: `superseded by row ${record.rowId}`,
        processedAt,
      },
      {
        where: {
          and: [
            { businessObjectCode: { eq: record.businessObjectCode } },
            { sapKey: { eq: record.sapKey } },
            { status: { eq: FAILED } },
            { rowId: { lt: record.rowId } },
          ],
        },
      } satisfies QueryStatement,
    );
  }

  async markFailed(
    record: BusinessPartnerPortalSapPullRecord,
    errorMessage: string,
  ): Promise<void> {
    await this.updateRecordService.main({
      id: record.id,
      status: FAILED,
      attempts: record.attempts + 1,
      errorMessage,
    });
  }
}
