/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerFindPromotionByIdHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.promotion.get')
export class BillerFindPromotionByIdResolver {
  constructor(private readonly handler: BillerFindPromotionByIdHandler) {}

  @Query('billerFindPromotionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerPromotion> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
