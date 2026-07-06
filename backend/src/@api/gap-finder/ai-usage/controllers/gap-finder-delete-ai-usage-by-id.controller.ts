/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsageDto } from '@api/gap-finder/ai-usage';
import { GapFinderDeleteAiUsageByIdHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usage/delete')
@Auth('gapFinder.aiUsage.delete')
export class GapFinderDeleteAiUsageByIdController {
  constructor(private readonly handler: GapFinderDeleteAiUsageByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete ai-usage by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderAiUsageDto,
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
