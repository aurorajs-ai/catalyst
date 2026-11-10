/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningDeleteProcessByIdHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.process.delete')
export class ProductionPlanningDeleteProcessByIdResolver {
  constructor(private readonly handler: ProductionPlanningDeleteProcessByIdHandler) {}

  @Mutation('productionPlanningDeleteProcessById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProcess> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
