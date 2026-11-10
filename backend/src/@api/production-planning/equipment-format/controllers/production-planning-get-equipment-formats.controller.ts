/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { ProductionPlanningEquipmentFormatDto } from '@api/production-planning/equipment-format/index.js';
import { ProductionPlanningGetEquipmentFormatsHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-format')
@Controller('production-planning/equipment-formats/get')
@Auth('productionPlanning.equipmentFormat.get')
export class ProductionPlanningGetEquipmentFormatsController {
  constructor(private readonly handler: ProductionPlanningGetEquipmentFormatsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get equipment-formats according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ProductionPlanningEquipmentFormatDto],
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
