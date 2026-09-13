/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql';
import { ProductionPlanningDeleteEquipmentsProcessesService } from '@app/production-planning/equipment-process/application/delete/production-planning-delete-equipments-processes.service';
import { ProductionPlanningGetEquipmentsProcessesService } from '@app/production-planning/equipment-process/application/get/production-planning-get-equipments-processes.service';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteEquipmentsProcessesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ProductionPlanningDeleteEquipmentsProcessesService,
    private readonly getService: ProductionPlanningGetEquipmentsProcessesService,
  ) {}

  @EmitEvent('productionPlanning.equipmentProcess.deleted')
  @Format(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess[]> {
    const equipmentsProcesses = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return equipmentsProcesses;
  }
}
