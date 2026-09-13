/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql';
import { SapIntegrationFindSapEventLogService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log.service';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain';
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
