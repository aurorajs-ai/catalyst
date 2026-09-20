/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenterDto } from '@api/production-planning/production-center/index.js';
import { ProductionPlanningFindProductionCenterByIdHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-center')
@Controller('production-planning/production-center/find')
@Auth('productionPlanning.productionCenter.get')
export class ProductionPlanningFindProductionCenterByIdController {
  constructor(private readonly handler: ProductionPlanningFindProductionCenterByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find production-center by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningProductionCenterDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
