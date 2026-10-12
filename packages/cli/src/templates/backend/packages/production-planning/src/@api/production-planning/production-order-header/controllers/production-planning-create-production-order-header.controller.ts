/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionOrderHeaderDto,
  ProductionPlanningProductionOrderHeaderDto,
} from '@api/production-planning/production-order-header/index.js';
import { ProductionPlanningCreateProductionOrderHeaderHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-header')
@Controller('production-planning/production-order-header/create')
@Auth('productionPlanning.productionOrderHeader.create')
export class ProductionPlanningCreateProductionOrderHeaderController {
  constructor(private readonly handler: ProductionPlanningCreateProductionOrderHeaderHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create production-order-header' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionOrderHeaderDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateProductionOrderHeaderDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
