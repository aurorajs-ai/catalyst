/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningAccountProductionOrderPositionDto } from '@api/production-planning/account-production-order-position/index.js';
import { ProductionPlanningFindAccountProductionOrderPositionByIdHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] account-production-order-position')
@Controller('production-planning/account-production-order-position/find')
@Auth('productionPlanning.accountProductionOrderPosition.get')
export class ProductionPlanningFindAccountProductionOrderPositionByIdController {
  constructor(
    private readonly handler: ProductionPlanningFindAccountProductionOrderPositionByIdHandler,
  ) {}

  @Post(':accountId/:productionOrderPositionId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find account-production-order-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningAccountProductionOrderPositionDto,
  })
  async main(
    @Param('accountId') accountId: string,
    @Param('productionOrderPositionId') productionOrderPositionId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(accountId, productionOrderPositionId, constraint, {
      timezone,
    });
  }
}
