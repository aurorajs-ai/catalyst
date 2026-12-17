/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition, FiscalUpdatePositionsInput } from '@api/graphql.js';
import { FiscalUpdatePositionsHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.position.update')
export class FiscalUpdatePositionsResolver {
  constructor(private readonly handler: FiscalUpdatePositionsHandler) {}

  @Mutation('fiscalUpdatePositions')
  async main(
    @Args('payload') payload: FiscalUpdatePositionsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalPosition[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
