/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerFindTransitByIdHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.get')
export class BillerFindTransitByIdResolver {
  constructor(private readonly handler: BillerFindTransitByIdHandler) {}

  @Query('billerFindTransitById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
