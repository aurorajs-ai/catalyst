/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationDrizzleSapEventLogRepository } from '@app/sap-integration/sap-event-log/infrastructure/drizzle/sap-integration-drizzle-sap-event-log.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapEventLogsService {
  constructor(private readonly repository: SapIntegrationDrizzleSapEventLogRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const sapEventLogs = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (sapEventLogs.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
