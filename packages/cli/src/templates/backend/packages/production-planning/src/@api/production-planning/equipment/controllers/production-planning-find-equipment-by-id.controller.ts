/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningEquipmentDto } from '@api/production-planning/equipment/index.js';
import { ProductionPlanningFindEquipmentByIdHandler } from '@app/production-planning/equipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment')
@Controller('production-planning/equipment/find')
@Auth('productionPlanning.equipment.get')
export class ProductionPlanningFindEquipmentByIdController {
  constructor(private readonly handler: ProductionPlanningFindEquipmentByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find equipment by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningEquipmentDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
