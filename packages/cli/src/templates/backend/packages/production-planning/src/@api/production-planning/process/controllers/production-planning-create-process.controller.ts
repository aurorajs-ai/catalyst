/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import {
  ProductionPlanningCreateProcessDto,
  ProductionPlanningProcessDto,
} from '@api/production-planning/process/index.js';
import { ProductionPlanningCreateProcessHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] process')
@Controller('production-planning/process/create')
@Auth('productionPlanning.process.create')
export class ProductionPlanningCreateProcessController {
  constructor(private readonly handler: ProductionPlanningCreateProcessHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create process' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProcessDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateProcessDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
