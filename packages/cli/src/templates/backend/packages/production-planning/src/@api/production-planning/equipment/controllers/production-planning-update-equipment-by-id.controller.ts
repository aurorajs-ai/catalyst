/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningEquipmentDto,
  ProductionPlanningUpdateEquipmentByIdDto,
} from '@api/production-planning/equipment/index.js';
import { ProductionPlanningUpdateEquipmentByIdHandler } from '@app/production-planning/equipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment')
@Controller('production-planning/equipment/update')
@Auth('productionPlanning.equipment.update')
export class ProductionPlanningUpdateEquipmentByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateEquipmentByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update equipment by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningEquipmentDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateEquipmentByIdDto,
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
