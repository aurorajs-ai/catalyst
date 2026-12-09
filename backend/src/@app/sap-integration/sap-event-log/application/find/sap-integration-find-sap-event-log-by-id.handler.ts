/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationFindSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log-by-id.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapEventLogByIdHandler {
  constructor(private readonly findByIdService: SapIntegrationFindSapEventLogByIdService) {}

  @Format(SapIntegrationSapEventLogFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    const sapEventLog = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sapEventLog) {
      throw new NotFoundException(`SapIntegrationSapEventLog with id: ${id}, not found`);
    }

    return sapEventLog;
  }
}
