/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import {
  ProductionPlanningProductionCenterDto,
  ProductionPlanningUpdateProductionCenterByIdDto,
} from '@api/production-planning/production-center/index.js';
import { ProductionPlanningUpdateProductionCenterByIdHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-center')
@Controller('production-planning/production-center/update')
@Auth('productionPlanning.productionCenter.update')
export class ProductionPlanningUpdateProductionCenterByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateProductionCenterByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update production-center by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningProductionCenterDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateProductionCenterByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
