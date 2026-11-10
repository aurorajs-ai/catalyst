/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningAccountProductionOrderPositionDto } from '@api/production-planning/account-production-order-position/index.js';
import { ProductionPlanningGetAccountsProductionOrderPositionsHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] account-production-order-position')
@Controller('production-planning/accounts-production-order-positions/get')
@Auth('productionPlanning.accountProductionOrderPosition.get')
export class ProductionPlanningGetAccountsProductionOrderPositionsController {
  constructor(
    private readonly handler: ProductionPlanningGetAccountsProductionOrderPositionsHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get accounts-production-order-positions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ProductionPlanningAccountProductionOrderPositionDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
