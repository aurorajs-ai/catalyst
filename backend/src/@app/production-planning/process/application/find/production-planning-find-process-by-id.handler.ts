/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningFindProcessByIdService } from '@app/production-planning/process/application/find/production-planning-find-process-by-id.service.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProcessByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindProcessByIdService) {}

  @Format(ProductionPlanningProcessFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    const process = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!process) {
      throw new NotFoundException(`ProductionPlanningProcess with id: ${id}, not found`);
    }

    return process;
  }
}
