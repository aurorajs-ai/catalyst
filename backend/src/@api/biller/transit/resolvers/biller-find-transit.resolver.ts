/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerFindTransitHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.get')
export class BillerFindTransitResolver {
  constructor(private readonly handler: BillerFindTransitHandler) {}

  @Query('billerFindTransit')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
