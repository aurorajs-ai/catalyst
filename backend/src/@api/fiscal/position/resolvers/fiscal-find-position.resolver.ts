/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalFindPositionHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.position.get')
export class FiscalFindPositionResolver {
  constructor(private readonly handler: FiscalFindPositionHandler) {}

  @Query('fiscalFindPosition')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalPosition> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
