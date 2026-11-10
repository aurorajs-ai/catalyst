/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEventDto } from '@api/production-planning/production-order-position-event/index.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position-event')
@Controller('production-planning/production-order-position-event/find')
@Auth('productionPlanning.productionOrderPositionEvent.get')
export class ProductionPlanningFindProductionOrderPositionEventByIdController {
  constructor(
    private readonly handler: ProductionPlanningFindProductionOrderPositionEventByIdHandler,
  ) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find production-order-position-event by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningProductionOrderPositionEventDto,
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
