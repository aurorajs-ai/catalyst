/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeaderDto } from '@api/production-planning/production-order-header/index.js';
import { ProductionPlanningGetProductionOrderHeadersHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-header')
@Controller('production-planning/production-order-headers/get')
@Auth('productionPlanning.productionOrderHeader.get')
export class ProductionPlanningGetProductionOrderHeadersController {
  constructor(private readonly handler: ProductionPlanningGetProductionOrderHeadersHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get production-order-headers according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ProductionPlanningProductionOrderHeaderDto],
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
