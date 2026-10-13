/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import {
  ProductionPlanningCreateIssueTypeDto,
  ProductionPlanningIssueTypeDto,
} from '@api/production-planning/issue-type/index.js';
import { ProductionPlanningCreateIssueTypeHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] issue-type')
@Controller('production-planning/issue-type/create')
@Auth('productionPlanning.issueType.create')
export class ProductionPlanningCreateIssueTypeController {
  constructor(private readonly handler: ProductionPlanningCreateIssueTypeHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create issue-type' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningIssueTypeDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateIssueTypeDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
