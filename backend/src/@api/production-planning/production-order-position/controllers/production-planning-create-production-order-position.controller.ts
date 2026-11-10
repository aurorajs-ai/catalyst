/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionDto,
  ProductionPlanningProductionOrderPositionDto,
} from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningCreateProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-position/create')
@Auth('productionPlanning.productionOrderPosition.create')
export class ProductionPlanningCreateProductionOrderPositionController {
  constructor(private readonly handler: ProductionPlanningCreateProductionOrderPositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create production-order-position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionOrderPositionDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateProductionOrderPositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
