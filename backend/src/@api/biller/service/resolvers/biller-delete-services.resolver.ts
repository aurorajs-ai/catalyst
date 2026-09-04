/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerDeleteServicesHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.delete')
export class BillerDeleteServicesResolver {
  constructor(private readonly handler: BillerDeleteServicesHandler) {}

  @Mutation('billerDeleteServices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerService[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
