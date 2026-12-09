/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationCreateSapPullSourceInput,
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourceByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/find/sap-integration-find-sap-pull-source-by-id.service.js';
import { SapIntegrationUpsertSapPullSourceService } from '@app/sap-integration/sap-pull-source/application/upsert/sap-integration-upsert-sap-pull-source.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpsertSapPullSourceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: SapIntegrationUpsertSapPullSourceService,
    private readonly findByIdService: SapIntegrationFindSapPullSourceByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullSource.upserted')
  @ApplySchema({ schema: SapIntegrationSapPullSourceFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapPullSourceByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource> {
    await this.upsertService.main(payload as SapIntegrationCreateSapPullSourceInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
