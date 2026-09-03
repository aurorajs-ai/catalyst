/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitInput } from '@api/graphql';
import { BillerCreateTransitsHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.create')
export class BillerCreateTransitsResolver {
  constructor(private readonly handler: BillerCreateTransitsHandler) {}

  @Mutation('billerCreateTransits')
  async main(
    @Args('payload') payload: BillerCreateTransitInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
