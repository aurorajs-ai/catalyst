/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerCreatePromotionInput, BillerPromotion } from '@api/graphql';
import { BillerCreatePromotionHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.promotion.create')
export class BillerCreatePromotionResolver {
  constructor(private readonly handler: BillerCreatePromotionHandler) {}

  @Mutation('billerCreatePromotion')
  async main(
    @Args('payload') payload: BillerCreatePromotionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerPromotion> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
