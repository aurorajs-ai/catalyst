/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningUpdateProductionOrderPositionEventByIdDto } from '@api/production-planning/production-order-position-event/index.js';
import { ProductionPlanningFinishProductionProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position-event')
@Controller('production-planning/production-order-position-event/finish-production')
@Auth('productionPlanning.productionOrderPositionEvent.update')
export class ProductionPlanningFinishProductionProductionOrderPositionEventController {
  constructor(
    private readonly handler: ProductionPlanningFinishProductionProductionOrderPositionEventHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'finish-production production-order-position-event' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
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
