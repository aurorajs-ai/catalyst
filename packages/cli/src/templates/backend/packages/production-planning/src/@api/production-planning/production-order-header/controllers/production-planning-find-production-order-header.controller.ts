/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { ProductionPlanningProductionOrderHeaderDto } from '@api/production-planning/production-order-header/index.js';
import { ProductionPlanningFindProductionOrderHeaderHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-header')
@Controller('production-planning/production-order-header/find')
@Auth('productionPlanning.productionOrderHeader.get')
export class ProductionPlanningFindProductionOrderHeaderController {
  constructor(private readonly handler: ProductionPlanningFindProductionOrderHeaderHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find production-order-header according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionOrderHeaderDto,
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
