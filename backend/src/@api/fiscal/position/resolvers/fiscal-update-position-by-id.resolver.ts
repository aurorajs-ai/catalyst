/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition, FiscalUpdatePositionByIdInput } from '@api/graphql.js';
import { FiscalUpdatePositionByIdHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.position.update')
export class FiscalUpdatePositionByIdResolver {
  constructor(private readonly handler: FiscalUpdatePositionByIdHandler) {}

  @Mutation('fiscalUpdatePositionById')
  async main(
    @Args('payload') payload: FiscalUpdatePositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
