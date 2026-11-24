/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorsInput,
} from '@api/graphql.js';
import { SapIntegrationGetSapSyncErrorsService } from '@app/sap-integration/sap-sync-error/application/get/sap-integration-get-sap-sync-errors.service.js';
import { SapIntegrationUpdateSapSyncErrorsService } from '@app/sap-integration/sap-sync-error/application/update/sap-integration-update-sap-sync-errors.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapSyncErrorsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: SapIntegrationUpdateSapSyncErrorsService,
    private readonly getService: SapIntegrationGetSapSyncErrorsService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.updated')
  @ApplySchema({ schema: SapIntegrationSapSyncErrorFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapSyncErrorsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
