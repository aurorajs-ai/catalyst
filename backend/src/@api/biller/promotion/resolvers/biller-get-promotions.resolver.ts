/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerGetPromotionsHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.promotion.get')
export class BillerGetPromotionsResolver {
  constructor(private readonly handler: BillerGetPromotionsHandler) {}

  @Query('billerGetPromotions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerPromotion[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
