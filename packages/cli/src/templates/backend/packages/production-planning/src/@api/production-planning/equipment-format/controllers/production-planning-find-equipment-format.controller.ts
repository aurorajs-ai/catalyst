/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormatDto } from '@api/production-planning/equipment-format/index.js';
import { ProductionPlanningFindEquipmentFormatHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-format')
@Controller('production-planning/equipment-format/find')
@Auth('productionPlanning.equipmentFormat.get')
export class ProductionPlanningFindEquipmentFormatController {
  constructor(private readonly handler: ProductionPlanningFindEquipmentFormatHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find equipment-format according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningEquipmentFormatDto,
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
