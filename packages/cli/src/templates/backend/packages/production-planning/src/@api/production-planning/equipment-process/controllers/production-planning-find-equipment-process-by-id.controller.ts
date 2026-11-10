/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcessDto } from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningFindEquipmentProcessByIdHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipment-process/find')
@Auth('productionPlanning.equipmentProcess.get')
export class ProductionPlanningFindEquipmentProcessByIdController {
  constructor(private readonly handler: ProductionPlanningFindEquipmentProcessByIdHandler) {}

  @Post(':equipmentId/:processId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find equipment-process by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningEquipmentProcessDto,
  })
  async main(
    @Param('equipmentId') equipmentId: string,
    @Param('processId') processId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(equipmentId, processId, constraint, {
      timezone,
    });
  }
}
