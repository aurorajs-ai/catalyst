/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingFindDataChangeHandler } from '@app/auditing/data-change/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('auditing.dataChange.get')
export class AuditingFindDataChangeResolver {
  constructor(private readonly handler: AuditingFindDataChangeHandler) {}

  @Query('auditingFindDataChange')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AuditingDataChange> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
