/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningPaginateEquipmentFormatsHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-format')
@Controller('production-planning/equipment-formats/paginate')
@Auth('productionPlanning.equipmentFormat.get')
export class ProductionPlanningPaginateEquipmentFormatsController {
  constructor(private readonly handler: ProductionPlanningPaginateEquipmentFormatsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate equipment-formats' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
