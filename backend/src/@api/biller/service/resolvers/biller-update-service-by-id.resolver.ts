/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService, BillerUpdateServiceByIdInput } from '@api/graphql';
import { BillerUpdateServiceByIdHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.update')
export class BillerUpdateServiceByIdResolver {
  constructor(private readonly handler: BillerUpdateServiceByIdHandler) {}

  @Mutation('billerUpdateServiceById')
  async main(
    @Args('payload') payload: BillerUpdateServiceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerService> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
