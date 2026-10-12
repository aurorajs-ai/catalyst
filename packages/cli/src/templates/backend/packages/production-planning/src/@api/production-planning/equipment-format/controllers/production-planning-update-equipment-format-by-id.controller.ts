/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import {
  ProductionPlanningEquipmentFormatDto,
  ProductionPlanningUpdateEquipmentFormatByIdDto,
} from '@api/production-planning/equipment-format/index.js';
import { ProductionPlanningUpdateEquipmentFormatByIdHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-format')
@Controller('production-planning/equipment-format/update')
@Auth('productionPlanning.equipmentFormat.update')
export class ProductionPlanningUpdateEquipmentFormatByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateEquipmentFormatByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update equipment-format by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningEquipmentFormatDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateEquipmentFormatByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
