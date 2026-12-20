/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationDeleteSapEventLogsService } from '@app/sap-integration/sap-event-log/application/delete/sap-integration-delete-sap-event-logs.service.js';
import { SapIntegrationGetSapEventLogsService } from '@app/sap-integration/sap-event-log/application/get/sap-integration-get-sap-event-logs.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapEventLogsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: SapIntegrationDeleteSapEventLogsService,
    private readonly getService: SapIntegrationGetSapEventLogsService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.deleted')
  @Format(SapIntegrationSapEventLogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const sapEventLogs = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapEventLogs;
  }
}
