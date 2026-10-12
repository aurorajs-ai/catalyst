/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import {
  ProductionPlanningCreateProductionOrderPositionEventDto,
  ProductionPlanningProductionOrderPositionEventDto,
} from '@api/production-planning/production-order-position-event/index.js';
import { ProductionPlanningCreateProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position-event')
@Controller('production-planning/production-order-position-event/create')
@Auth('productionPlanning.productionOrderPositionEvent.create')
export class ProductionPlanningCreateProductionOrderPositionEventController {
  constructor(
    private readonly handler: ProductionPlanningCreateProductionOrderPositionEventHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create production-order-position-event' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionOrderPositionEventDto,
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Body() payload: ProductionPlanningCreateProductionOrderPositionEventDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(account.id, payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
