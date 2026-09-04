/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerDrizzlePromotionRepository } from '@app/biller/promotion/infrastructure/drizzle/biller-drizzle-promotion.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindPromotionByIdService {
  constructor(private readonly repository: BillerDrizzlePromotionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion> {
    const promotion = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return promotion;
  }
}
