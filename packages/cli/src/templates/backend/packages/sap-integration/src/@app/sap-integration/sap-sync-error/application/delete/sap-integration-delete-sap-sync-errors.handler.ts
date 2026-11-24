/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationDeleteSapSyncErrorsService } from '@app/sap-integration/sap-sync-error/application/delete/sap-integration-delete-sap-sync-errors.service.js';
import { SapIntegrationGetSapSyncErrorsService } from '@app/sap-integration/sap-sync-error/application/get/sap-integration-get-sap-sync-errors.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapSyncErrorsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: SapIntegrationDeleteSapSyncErrorsService,
    private readonly getService: SapIntegrationGetSapSyncErrorsService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.deleted')
  @Format(SapIntegrationSapSyncErrorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError[]> {
    const sapSyncErrors = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapSyncErrors;
  }
}
