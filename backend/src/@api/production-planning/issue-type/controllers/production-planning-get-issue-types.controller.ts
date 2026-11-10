/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { ProductionPlanningIssueTypeDto } from '@api/production-planning/issue-type/index.js';
import { ProductionPlanningGetIssueTypesHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] issue-type')
@Controller('production-planning/issue-types/get')
@Auth('productionPlanning.issueType.get')
export class ProductionPlanningGetIssueTypesController {
  constructor(private readonly handler: ProductionPlanningGetIssueTypesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get issue-types according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ProductionPlanningIssueTypeDto],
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
