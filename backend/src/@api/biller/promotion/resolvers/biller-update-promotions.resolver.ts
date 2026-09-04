/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion, BillerUpdatePromotionsInput } from '@api/graphql';
import { BillerUpdatePromotionsHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.promotion.update')
export class BillerUpdatePromotionsResolver {
  constructor(private readonly handler: BillerUpdatePromotionsHandler) {}

  @Mutation('billerUpdatePromotions')
  async main(
    @Args('payload') payload: BillerUpdatePromotionsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerPromotion[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
