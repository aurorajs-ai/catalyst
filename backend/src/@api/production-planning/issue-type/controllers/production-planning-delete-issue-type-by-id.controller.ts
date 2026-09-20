/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueTypeDto } from '@api/production-planning/issue-type/index.js';
import { ProductionPlanningDeleteIssueTypeByIdHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] issue-type')
@Controller('production-planning/issue-type/delete')
@Auth('productionPlanning.issueType.delete')
export class ProductionPlanningDeleteIssueTypeByIdController {
  constructor(private readonly handler: ProductionPlanningDeleteIssueTypeByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete issue-type by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ProductionPlanningIssueTypeDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
