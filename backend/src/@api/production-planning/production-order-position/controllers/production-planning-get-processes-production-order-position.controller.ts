/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningProcessDto } from '@api/production-planning/process/index.js';
import { ProductionPlanningGetProcessesProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-position/get-processes')
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningGetProcessesProductionOrderPositionController {
  constructor(
    private readonly handler: ProductionPlanningGetProcessesProductionOrderPositionHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-processes production-order-position' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: [ProductionPlanningProcessDto],
  })
  async main(@Body('productionOrderPositionId') productionOrderPositionId: string) {
    return await this.handler.main(productionOrderPositionId);
  }
}
