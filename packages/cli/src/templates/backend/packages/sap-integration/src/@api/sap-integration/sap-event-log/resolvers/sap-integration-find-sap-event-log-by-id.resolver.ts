/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationFindSapEventLogByIdHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.get')
export class SapIntegrationFindSapEventLogByIdResolver {
  constructor(private readonly handler: SapIntegrationFindSapEventLogByIdHandler) {}

  @Query('sapIntegrationFindSapEventLogById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
