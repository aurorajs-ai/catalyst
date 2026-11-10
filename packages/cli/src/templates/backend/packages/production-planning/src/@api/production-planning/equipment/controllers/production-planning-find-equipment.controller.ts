/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningEquipmentDto } from '@api/production-planning/equipment/index.js';
import { ProductionPlanningFindEquipmentHandler } from '@app/production-planning/equipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment')
@Controller('production-planning/equipment/find')
@Auth('productionPlanning.equipment.get')
export class ProductionPlanningFindEquipmentController {
  constructor(private readonly handler: ProductionPlanningFindEquipmentHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find equipment according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningEquipmentDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
