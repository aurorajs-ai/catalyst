/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import {
  ProductionPlanningCreateEquipmentFormatDto,
  ProductionPlanningEquipmentFormatDto,
} from '@api/production-planning/equipment-format/index.js';
import { ProductionPlanningCreateEquipmentFormatHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-format')
@Controller('production-planning/equipment-format/create')
@Auth('productionPlanning.equipmentFormat.create')
export class ProductionPlanningCreateEquipmentFormatController {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentFormatHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create equipment-format' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningEquipmentFormatDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateEquipmentFormatDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
