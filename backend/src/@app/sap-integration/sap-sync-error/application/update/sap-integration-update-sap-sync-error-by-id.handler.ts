/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
} from '@api/graphql';
import {
  SapIntegrationFindSapSyncErrorByIdService,
  SapIntegrationUpdateSapSyncErrorByIdService,
} from '@app/sap-integration/sap-sync-error';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapSyncErrorByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: SapIntegrationUpdateSapSyncErrorByIdService,
    private readonly findByIdService: SapIntegrationFindSapSyncErrorByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.updated')
  @ApplySchema(SapIntegrationSapSyncErrorFieldSchema)
  async main(
    payload: SapIntegrationUpdateSapSyncErrorByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    const sapSyncError = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sapSyncError) {
      throw new NotFoundException(`SapIntegrationSapSyncError with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, sapSyncError);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
