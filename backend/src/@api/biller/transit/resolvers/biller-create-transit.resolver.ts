/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitInput, BillerTransit } from '@api/graphql';
import { BillerCreateTransitHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.create')
export class BillerCreateTransitResolver {
  constructor(private readonly handler: BillerCreateTransitHandler) {}

  @Mutation('billerCreateTransit')
  async main(
    @Args('payload') payload: BillerCreateTransitInput,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
