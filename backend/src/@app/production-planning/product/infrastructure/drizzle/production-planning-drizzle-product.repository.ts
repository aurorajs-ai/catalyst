/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import {
  ProductionPlanningCreateProductInput,
  ProductionPlanningProduct,
  ProductionPlanningUpdateProductByIdInput,
  ProductionPlanningUpdateProductsInput,
} from '@api/graphql.js';
import { productionPlanningProductTable } from '@app/production-planning/product/infrastructure/drizzle/production-planning-drizzle-product.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleProductRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductTable.$inferSelect,
  ProductionPlanningProduct,
  ProductionPlanningCreateProductInput,
  ProductionPlanningUpdateProductByIdInput,
  ProductionPlanningUpdateProductsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductTable;
    this.queryKey = 'productionPlanningProduct';
    this.aggregateName = 'ProductionPlanningProduct';
  }
}
