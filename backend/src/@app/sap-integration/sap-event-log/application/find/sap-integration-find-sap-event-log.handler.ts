/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationFindSapEventLogService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapEventLogHandler {
  constructor(private readonly findService: SapIntegrationFindSapEventLogService) {}

  @Format(SapIntegrationSapEventLogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    const sapEventLog = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sapEventLog) {
      throw new NotFoundException(`SapIntegrationSapEventLog not found`);
    }

    return sapEventLog;
  }
}
