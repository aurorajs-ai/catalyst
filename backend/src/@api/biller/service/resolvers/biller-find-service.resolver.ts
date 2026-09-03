/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerFindServiceHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.get')
export class BillerFindServiceResolver {
  constructor(private readonly handler: BillerFindServiceHandler) {}

  @Query('billerFindService')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerService> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
