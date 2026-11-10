/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import {
  ProductionPlanningCreateProductionCenterDto,
  ProductionPlanningProductionCenterDto,
} from '@api/production-planning/production-center/index.js';
import { ProductionPlanningCreateProductionCenterHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-center')
@Controller('production-planning/production-center/create')
@Auth('productionPlanning.productionCenter.create')
export class ProductionPlanningCreateProductionCenterController {
  constructor(private readonly handler: ProductionPlanningCreateProductionCenterHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create production-center' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductionCenterDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateProductionCenterDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
