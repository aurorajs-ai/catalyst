/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import {
  ProductionPlanningProcess,
  ProductionPlanningUpdateProcessByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateProcessByIdHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.process.update')
export class ProductionPlanningUpdateProcessByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateProcessByIdHandler) {}

  @Mutation('productionPlanningUpdateProcessById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProcessByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProcess> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
