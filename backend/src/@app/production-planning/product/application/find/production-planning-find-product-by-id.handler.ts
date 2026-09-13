/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql';
import { ProductionPlanningFindProductByIdService } from '@app/production-planning/product/application/find/production-planning-find-product-by-id.service';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindProductByIdService) {}

  @Format(ProductionPlanningProductFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    const product = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!product) {
      throw new NotFoundException(`ProductionPlanningProduct with id: ${id}, not found`);
    }

    return product;
  }
}
