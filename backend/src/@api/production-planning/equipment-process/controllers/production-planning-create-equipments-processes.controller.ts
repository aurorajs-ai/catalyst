/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessDto,
  ProductionPlanningEquipmentProcessDto,
} from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningCreateEquipmentsProcessesHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipments-processes/create')
@Auth('productionPlanning.equipmentProcess.create')
export class ProductionPlanningCreateEquipmentsProcessesController {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentsProcessesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create equipments-processes in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ProductionPlanningEquipmentProcessDto],
  })
  @ApiBody({ type: [ProductionPlanningCreateEquipmentProcessDto] })
  async main(
    @Body() payload: ProductionPlanningCreateEquipmentProcessDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
