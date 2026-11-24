/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationCreateSapEventLogInput, SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationCreateSapEventLogHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.create')
export class SapIntegrationCreateSapEventLogResolver {
  constructor(private readonly handler: SapIntegrationCreateSapEventLogHandler) {}

  @Mutation('sapIntegrationCreateSapEventLog')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapEventLogInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
