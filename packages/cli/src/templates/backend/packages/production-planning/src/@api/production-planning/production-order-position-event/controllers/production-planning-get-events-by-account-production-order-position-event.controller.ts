/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { ProductionPlanningProductionOrderPositionEventDto } from '@api/production-planning/production-order-position-event/index.js';
import { ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position-event')
@Controller('production-planning/production-order-position-event/get-events-by-account')
@Auth('productionPlanning.productionOrderPositionEvent.get')
export class ProductionPlanningGetEventsByAccountProductionOrderPositionEventController {
  constructor(
    private readonly handler: ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-events-by-account production-order-position-event' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: [ProductionPlanningProductionOrderPositionEventDto],
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(account.id, queryStatement, constraint, {
      timezone,
    });
  }
}
