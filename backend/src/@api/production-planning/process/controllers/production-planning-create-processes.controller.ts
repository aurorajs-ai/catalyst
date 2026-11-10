/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import {
  ProductionPlanningCreateProcessDto,
  ProductionPlanningProcessDto,
} from '@api/production-planning/process/index.js';
import { ProductionPlanningCreateProcessesHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] process')
@Controller('production-planning/processes/create')
@Auth('productionPlanning.process.create')
export class ProductionPlanningCreateProcessesController {
  constructor(private readonly handler: ProductionPlanningCreateProcessesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create processes in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ProductionPlanningProcessDto],
  })
  @ApiBody({ type: [ProductionPlanningCreateProcessDto] })
  async main(
    @Body() payload: ProductionPlanningCreateProcessDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
