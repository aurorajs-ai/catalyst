/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerCreatePromotionInput } from '@api/graphql';
import { BillerCreatePromotionsHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.promotion.create')
export class BillerCreatePromotionsResolver {
  constructor(private readonly handler: BillerCreatePromotionsHandler) {}

  @Mutation('billerCreatePromotions')
  async main(
    @Args('payload') payload: BillerCreatePromotionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
