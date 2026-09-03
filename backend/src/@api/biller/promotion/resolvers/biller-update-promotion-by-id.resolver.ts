/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion, BillerUpdatePromotionByIdInput } from '@api/graphql';
import { BillerUpdatePromotionByIdHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.promotion.update')
export class BillerUpdatePromotionByIdResolver {
  constructor(private readonly handler: BillerUpdatePromotionByIdHandler) {}

  @Mutation('billerUpdatePromotionById')
  async main(
    @Args('payload') payload: BillerUpdatePromotionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerPromotion> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
