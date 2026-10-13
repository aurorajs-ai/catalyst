/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentDto,
  ProductionPlanningEquipmentDto,
} from '@api/production-planning/equipment/index.js';
import { ProductionPlanningCreateEquipmentHandler } from '@app/production-planning/equipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment')
@Controller('production-planning/equipment/create')
@Auth('productionPlanning.equipment.create')
export class ProductionPlanningCreateEquipmentController {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create equipment' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningEquipmentDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateEquipmentDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
