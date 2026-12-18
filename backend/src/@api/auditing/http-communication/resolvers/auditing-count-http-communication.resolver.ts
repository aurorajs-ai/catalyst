/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingCountHttpCommunicationHandler } from '@app/auditing/http-communication/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('auditing.httpCommunication.get')
export class AuditingCountHttpCommunicationResolver {
  constructor(private readonly handler: AuditingCountHttpCommunicationHandler) {}

  @Query('auditingCountHttpCommunication')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
