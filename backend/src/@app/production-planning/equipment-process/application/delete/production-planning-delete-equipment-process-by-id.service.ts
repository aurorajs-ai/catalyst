/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningDrizzleEquipmentProcessRepository } from '@app/production-planning/equipment-process/infrastructure/drizzle/production-planning-drizzle-equipment-process.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteEquipmentProcessByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentProcessRepository) {}

  async main(
    equipmentId: string,
    processId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const equipmentProcess = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        equipmentId: equipmentId,
        processId: processId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        equipmentId: equipmentProcess.equipmentId,
        processId: equipmentProcess.processId,
      },
    });
  }
}
