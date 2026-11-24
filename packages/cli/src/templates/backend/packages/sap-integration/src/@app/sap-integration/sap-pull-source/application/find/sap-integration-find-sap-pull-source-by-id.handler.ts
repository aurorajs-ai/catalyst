/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSource } from '@api/graphql.js';
import { SapIntegrationFindSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/find/sap-integration-find-sap-pull-source-by-id.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapPullSourceByIdHandler {
  constructor(private readonly findByIdService: SapIntegrationFindSapPullSourceByIdService) {}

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

    return sapPullSource;
  }
}
