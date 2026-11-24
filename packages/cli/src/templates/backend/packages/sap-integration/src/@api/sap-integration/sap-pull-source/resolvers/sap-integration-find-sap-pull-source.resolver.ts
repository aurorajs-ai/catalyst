/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSource } from '@api/graphql.js';
import { SapIntegrationFindSapPullSourceHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullSource.get')
export class SapIntegrationFindSapPullSourceResolver {
  constructor(private readonly handler: SapIntegrationFindSapPullSourceHandler) {}

  @Query('sapIntegrationFindSapPullSource')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapPullSource> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
