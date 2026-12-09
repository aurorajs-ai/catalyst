/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationCreateSapPullSourceInput,
  SapIntegrationSapPullSource,
} from '@api/graphql.js';
import { SapIntegrationCreateSapPullSourceService } from '@app/sap-integration/sap-pull-source/application/create/sap-integration-create-sap-pull-source.service.js';
import { SapIntegrationFindSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/find/sap-integration-find-sap-pull-source-by-id.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationCreateSapPullSourceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: SapIntegrationCreateSapPullSourceService,
    private readonly findByIdService: SapIntegrationFindSapPullSourceByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullSource.created')
  @ApplySchema({ schema: SapIntegrationSapPullSourceFieldSchema, operation: 'create' })
  async main(
    payload: SapIntegrationCreateSapPullSourceInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
