/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPositionDto,
  ProductionPlanningCreateAccountProductionOrderPositionDto,
} from '@api/production-planning/account-production-order-position/index.js';
import { ProductionPlanningCreateAccountProductionOrderPositionHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] account-production-order-position')
@Controller('production-planning/account-production-order-position/create')
@Auth('productionPlanning.accountProductionOrderPosition.create')
export class ProductionPlanningCreateAccountProductionOrderPositionController {
  constructor(
    private readonly handler: ProductionPlanningCreateAccountProductionOrderPositionHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create account-production-order-position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningAccountProductionOrderPositionDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateAccountProductionOrderPositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
