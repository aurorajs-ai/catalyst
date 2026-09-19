/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionDto,
  ProductionPlanningProductionOrderPositionDto,
} from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningCreateProductionOrderPositionsHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-positions/create')
@Auth('productionPlanning.productionOrderPosition.create')
export class ProductionPlanningCreateProductionOrderPositionsController {
  constructor(private readonly handler: ProductionPlanningCreateProductionOrderPositionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create production-order-positions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ProductionPlanningProductionOrderPositionDto],
  })
  @ApiBody({ type: [ProductionPlanningCreateProductionOrderPositionDto] })
  async main(
    @Body() payload: ProductionPlanningCreateProductionOrderPositionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
