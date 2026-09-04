/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit, BillerUpdateTransitByIdInput } from '@api/graphql';
import { BillerUpdateTransitByIdHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.update')
export class BillerUpdateTransitByIdResolver {
  constructor(private readonly handler: BillerUpdateTransitByIdHandler) {}

  @Mutation('billerUpdateTransitById')
  async main(
    @Args('payload') payload: BillerUpdateTransitByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
