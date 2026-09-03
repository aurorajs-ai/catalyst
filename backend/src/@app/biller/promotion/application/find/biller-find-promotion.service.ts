/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerDrizzlePromotionRepository } from '@app/biller/promotion/infrastructure/drizzle/biller-drizzle-promotion.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindPromotionService {
  constructor(private readonly repository: BillerDrizzlePromotionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion> {
    const promotion = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return promotion;
  }
}
