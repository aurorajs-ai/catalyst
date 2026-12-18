/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingGetHttpCommunicationsHandler } from '@app/auditing/http-communication/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('auditing.httpCommunication.get')
export class AuditingGetHttpCommunicationsResolver {
  constructor(private readonly handler: AuditingGetHttpCommunicationsHandler) {}

  @Query('auditingGetHttpCommunications')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AuditingHttpCommunication[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
