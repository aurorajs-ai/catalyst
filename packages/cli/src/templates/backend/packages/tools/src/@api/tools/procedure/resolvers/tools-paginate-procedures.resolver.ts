/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateProceduresHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.get')
export class ToolsPaginateProceduresResolver {
  constructor(private readonly handler: ToolsPaginateProceduresHandler) {}

  @Query('toolsPaginateProcedures')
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
