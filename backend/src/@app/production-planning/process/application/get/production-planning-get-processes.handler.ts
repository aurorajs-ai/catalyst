/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningGetProcessesService } from '@app/production-planning/process/application/get/production-planning-get-processes.service.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetProcessesHandler {
  constructor(private readonly getService: ProductionPlanningGetProcessesService) {}

  @Format(ProductionPlanningProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
