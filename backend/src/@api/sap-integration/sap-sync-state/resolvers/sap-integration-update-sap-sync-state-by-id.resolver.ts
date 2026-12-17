/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapSyncStateByIdHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.update')
export class SapIntegrationUpdateSapSyncStateByIdResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncStateByIdHandler) {}

  @Mutation('sapIntegrationUpdateSapSyncStateById')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncStateByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
