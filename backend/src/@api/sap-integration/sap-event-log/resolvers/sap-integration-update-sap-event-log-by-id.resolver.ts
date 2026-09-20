/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import {
  SapIntegrationSapEventLog,
  SapIntegrationUpdateSapEventLogByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapEventLogByIdHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.update')
export class SapIntegrationUpdateSapEventLogByIdResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapEventLogByIdHandler) {}

  @Mutation('sapIntegrationUpdateSapEventLogById')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapEventLogByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
