/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingGetDataChangesHandler } from '@app/auditing/data-change/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('auditing.dataChange.get')
export class AuditingGetDataChangesResolver {
  constructor(private readonly handler: AuditingGetDataChangesHandler) {}

  @Query('auditingGetDataChanges')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AuditingDataChange[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
