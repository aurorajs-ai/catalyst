/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationDrizzleSapEventLogRepository } from '@app/sap-integration/sap-event-log/infrastructure/drizzle/sap-integration-drizzle-sap-event-log.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapEventLogByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapEventLogRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const sapEventLog = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(sapEventLog.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
