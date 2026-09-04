/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService, BillerUpdateServicesInput } from '@api/graphql';
import { BillerUpdateServicesHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.update')
export class BillerUpdateServicesResolver {
  constructor(private readonly handler: BillerUpdateServicesHandler) {}

  @Mutation('billerUpdateServices')
  async main(
    @Args('payload') payload: BillerUpdateServicesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerService[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
