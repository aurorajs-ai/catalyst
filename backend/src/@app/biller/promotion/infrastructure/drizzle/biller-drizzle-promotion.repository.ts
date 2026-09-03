/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import {
  BillerCreatePromotionInput,
  BillerPromotion,
  BillerUpdatePromotionByIdInput,
  BillerUpdatePromotionsInput,
} from '@api/graphql';
import { billerPromotionTable } from '@app/biller/promotion/infrastructure/drizzle/biller-drizzle-promotion.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzlePromotionRepository extends DrizzleCatalystRepository<
  typeof billerPromotionTable.$inferSelect,
  BillerPromotion,
  BillerCreatePromotionInput,
  BillerUpdatePromotionByIdInput,
  BillerUpdatePromotionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerPromotionTable;
    this.queryKey = 'billerPromotion';
    this.aggregateName = 'BillerPromotion';
  }
}
