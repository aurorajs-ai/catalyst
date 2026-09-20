/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenterDto } from '@api/production-planning/production-center/index.js';
import { ProductionPlanningFindProductionCenterHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-center')
@Controller('production-planning/production-center/find')
@Auth('productionPlanning.productionCenter.get')
export class ProductionPlanningFindProductionCenterController {
  constructor(private readonly handler: ProductionPlanningFindProductionCenterHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find production-center according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionCenterDto,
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
