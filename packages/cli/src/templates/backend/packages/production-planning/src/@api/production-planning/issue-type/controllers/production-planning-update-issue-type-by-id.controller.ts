/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import {
  ProductionPlanningIssueTypeDto,
  ProductionPlanningUpdateIssueTypeByIdDto,
} from '@api/production-planning/issue-type/index.js';
import { ProductionPlanningUpdateIssueTypeByIdHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] issue-type')
@Controller('production-planning/issue-type/update')
@Auth('productionPlanning.issueType.update')
export class ProductionPlanningUpdateIssueTypeByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateIssueTypeByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update issue-type by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningIssueTypeDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateIssueTypeByIdDto,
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
