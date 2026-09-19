/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderPositionEventDto,
  ProductionPlanningUpdateProductionOrderPositionEventByIdDto,
} from '@api/production-planning/production-order-position-event/index.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position-event')
@Controller('production-planning/production-order-position-event/update')
@Auth('productionPlanning.productionOrderPositionEvent.update')
export class ProductionPlanningUpdateProductionOrderPositionEventByIdController {
  constructor(
    private readonly handler: ProductionPlanningUpdateProductionOrderPositionEventByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update production-order-position-event by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningProductionOrderPositionEventDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateProductionOrderPositionEventByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
