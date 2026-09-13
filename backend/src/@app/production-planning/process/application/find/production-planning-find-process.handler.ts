/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql';
import { ProductionPlanningFindProcessService } from '@app/production-planning/process/application/find/production-planning-find-process.service';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProcessHandler {
  constructor(private readonly findService: ProductionPlanningFindProcessService) {}

  @Format(ProductionPlanningProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    const process = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!process) {
      throw new NotFoundException(`ProductionPlanningProcess not found`);
    }

    return process;
  }
}
