/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql';
import { ProductionPlanningFindProductService } from '@app/production-planning/product/application/find/production-planning-find-product.service';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductHandler {
  constructor(private readonly findService: ProductionPlanningFindProductService) {}

  @Format(ProductionPlanningProductFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    const product = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!product) {
      throw new NotFoundException(`ProductionPlanningProduct not found`);
    }

    return product;
  }
}
