/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningCreateEquipmentProcessInput } from '@api/graphql';
import { ProductionPlanningCreateEquipmentsProcessesHandler } from '@app/production-planning/equipment-process';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.create')
export class ProductionPlanningCreateEquipmentsProcessesResolver {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentsProcessesHandler) {}

  @Mutation('productionPlanningCreateEquipmentsProcesses')
  async main(
    @Args('payload') payload: ProductionPlanningCreateEquipmentProcessInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
