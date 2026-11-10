/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessDto,
  ProductionPlanningEquipmentProcessDto,
} from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningCreateEquipmentProcessHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipment-process/create')
@Auth('productionPlanning.equipmentProcess.create')
export class ProductionPlanningCreateEquipmentProcessController {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentProcessHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create equipment-process' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningEquipmentProcessDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateEquipmentProcessDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
