/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationDeleteSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/delete/sap-integration-delete-sap-event-log-by-id.service.js';
import { SapIntegrationFindSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log-by-id.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapEventLogByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: SapIntegrationDeleteSapEventLogByIdService,
    private readonly findByIdService: SapIntegrationFindSapEventLogByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sapEventLog;
  }
}
