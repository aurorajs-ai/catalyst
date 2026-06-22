/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql';
import { SapIntegrationFindSapEventLogHandler } from '@app/sap-integration/sap-event-log';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.get')
export class SapIntegrationFindSapEventLogResolver {
  constructor(private readonly handler: SapIntegrationFindSapEventLogHandler) {}

  @Query('sapIntegrationFindSapEventLog')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
