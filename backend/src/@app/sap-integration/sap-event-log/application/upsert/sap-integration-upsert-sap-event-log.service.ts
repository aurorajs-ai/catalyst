/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationCreateSapEventLogInput } from '@api/graphql';
import { SapIntegrationSequelizeSapEventLogRepository } from '@app/sap-integration/sap-event-log';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpsertSapEventLogService {
  constructor(private readonly repository: SapIntegrationSequelizeSapEventLogRepository) {}

  async main(
    payload: SapIntegrationCreateSapEventLogInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.upsert(payload, {
      upsertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
