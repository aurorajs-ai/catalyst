/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderDeleteDecisionByIdHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decision/delete')
@Auth('gapFinder.decision.delete')
export class GapFinderDeleteDecisionByIdController {
  constructor(private readonly handler: GapFinderDeleteDecisionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete decision by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderDecisionDto,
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
