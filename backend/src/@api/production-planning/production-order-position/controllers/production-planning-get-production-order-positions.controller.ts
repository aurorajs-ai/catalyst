/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProductionOrderPositionDto } from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningGetProductionOrderPositionsHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-positions/get')
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningGetProductionOrderPositionsController {
  constructor(private readonly handler: ProductionPlanningGetProductionOrderPositionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get production-order-positions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ProductionPlanningProductionOrderPositionDto],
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
