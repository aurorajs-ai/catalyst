/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationUpdateSapEventLogByIdInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapEventLogRepository } from '@app/sap-integration/sap-event-log/infrastructure/drizzle/sap-integration-drizzle-sap-event-log.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapEventLogByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapEventLogRepository) {}

  async main(
    payload: SapIntegrationUpdateSapEventLogByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
