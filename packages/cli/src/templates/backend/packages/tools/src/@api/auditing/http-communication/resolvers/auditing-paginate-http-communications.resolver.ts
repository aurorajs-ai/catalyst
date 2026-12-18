/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AuditingPaginateHttpCommunicationsHandler } from '@app/auditing/http-communication/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('auditing.httpCommunication.get')
export class AuditingPaginateHttpCommunicationsResolver {
  constructor(private readonly handler: AuditingPaginateHttpCommunicationsHandler) {}

  @Query('auditingPaginateHttpCommunications')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
