/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningOperatorAccountDto } from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-position/get-operator-accounts')
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningGetOperatorAccountsProductionOrderPositionController {
  constructor(
    private readonly handler: ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-operator-accounts production-order-position' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: [ProductionPlanningOperatorAccountDto],
  })
  async main() {
    return await this.handler.main();
  }
}
