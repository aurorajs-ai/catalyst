/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerDrizzlePromotionRepository } from '@app/biller/promotion/infrastructure/drizzle/biller-drizzle-promotion.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeletePromotionByIdService {
  constructor(private readonly repository: BillerDrizzlePromotionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const promotion = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(promotion.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
