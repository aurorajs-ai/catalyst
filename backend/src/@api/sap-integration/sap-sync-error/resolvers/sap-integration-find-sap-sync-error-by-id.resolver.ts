/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationFindSapSyncErrorByIdHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.get')
export class SapIntegrationFindSapSyncErrorByIdResolver {
  constructor(private readonly handler: SapIntegrationFindSapSyncErrorByIdHandler) {}

  @Query('sapIntegrationFindSapSyncErrorById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapSyncError> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
