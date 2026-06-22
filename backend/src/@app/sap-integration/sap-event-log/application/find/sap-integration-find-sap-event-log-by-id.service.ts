/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql';
import { SapIntegrationSequelizeSapEventLogRepository } from '@app/sap-integration/sap-event-log';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapEventLogByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapEventLogRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
