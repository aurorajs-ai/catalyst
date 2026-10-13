/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPositionDto,
  ProductionPlanningCreateAccountProductionOrderPositionDto,
} from '@api/production-planning/account-production-order-position/index.js';
import { ProductionPlanningCreateAccountsProductionOrderPositionsHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] account-production-order-position')
@Controller('production-planning/accounts-production-order-positions/create')
@Auth('productionPlanning.accountProductionOrderPosition.create')
export class ProductionPlanningCreateAccountsProductionOrderPositionsController {
  constructor(
    private readonly handler: ProductionPlanningCreateAccountsProductionOrderPositionsHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create accounts-production-order-positions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ProductionPlanningAccountProductionOrderPositionDto],
  })
  @ApiBody({ type: [ProductionPlanningCreateAccountProductionOrderPositionDto] })
  async main(
    @Body() payload: ProductionPlanningCreateAccountProductionOrderPositionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
