/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCreateServiceInput, BillerService } from '@api/graphql';
import { BillerCreateServiceHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.create')
export class BillerCreateServiceResolver {
  constructor(private readonly handler: BillerCreateServiceHandler) {}

  @Mutation('billerCreateService')
  async main(
    @Args('payload') payload: BillerCreateServiceInput,
    @Timezone() timezone?: string,
  ): Promise<BillerService> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
