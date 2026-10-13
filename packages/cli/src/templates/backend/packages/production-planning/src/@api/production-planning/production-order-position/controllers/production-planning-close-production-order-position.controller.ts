/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningCloseProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-position/close')
@Auth('productionPlanning.productionOrderPosition.update')
export class ProductionPlanningCloseProductionOrderPositionController {
  constructor(private readonly handler: ProductionPlanningCloseProductionOrderPositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'close production-order-position' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(@Body('id') id: string): Promise<boolean> {
    return await this.handler.main(id);
  }
}
