/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationUpdateSapEventLogsInput } from '@api/graphql';
import { SapIntegrationSequelizeSapEventLogRepository } from '@app/sap-integration/sap-event-log';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapEventLogsService {
  constructor(private readonly repository: SapIntegrationSequelizeSapEventLogRepository) {}

  async main(
    payload: SapIntegrationUpdateSapEventLogsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
