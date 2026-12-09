/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSource } from '@api/graphql.js';
import { SapIntegrationDeleteSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/delete/sap-integration-delete-sap-pull-source-by-id.service.js';
import { SapIntegrationFindSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/find/sap-integration-find-sap-pull-source-by-id.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapPullSourceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: SapIntegrationDeleteSapPullSourceByIdService,
    private readonly findByIdService: SapIntegrationFindSapPullSourceByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullSource.deleted')
  @Format(SapIntegrationSapPullSourceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource> {
    const sapPullSource = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sapPullSource) {
      throw new NotFoundException(`SapIntegrationSapPullSource with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sapPullSource;
  }
}
