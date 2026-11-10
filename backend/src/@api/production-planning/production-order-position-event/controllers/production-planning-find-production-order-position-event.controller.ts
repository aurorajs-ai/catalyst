/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEventDto } from '@api/production-planning/production-order-position-event/index.js';
import { ProductionPlanningFindProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position-event')
@Controller('production-planning/production-order-position-event/find')
@Auth('productionPlanning.productionOrderPositionEvent.get')
export class ProductionPlanningFindProductionOrderPositionEventController {
  constructor(
    private readonly handler: ProductionPlanningFindProductionOrderPositionEventHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find production-order-position-event according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionOrderPositionEventDto,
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
