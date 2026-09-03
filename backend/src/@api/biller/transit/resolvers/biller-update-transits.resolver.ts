/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit, BillerUpdateTransitsInput } from '@api/graphql';
import { BillerUpdateTransitsHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.update')
export class BillerUpdateTransitsResolver {
  constructor(private readonly handler: BillerUpdateTransitsHandler) {}

  @Mutation('billerUpdateTransits')
  async main(
    @Args('payload') payload: BillerUpdateTransitsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
