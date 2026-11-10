/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import {
  ProductionPlanningEquipmentProcessDto,
  ProductionPlanningUpdateEquipmentProcessByIdDto,
} from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningUpdateEquipmentProcessByIdHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipment-process/update')
@Auth('productionPlanning.equipmentProcess.update')
export class ProductionPlanningUpdateEquipmentProcessByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateEquipmentProcessByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update equipment-process by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningEquipmentProcessDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateEquipmentProcessByIdDto,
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
