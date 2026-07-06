/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsageDto, GapFinderUpdateAiUsageByIdDto } from '@api/gap-finder/ai-usage';
import { GapFinderUpdateAiUsageByIdHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usage/update')
@Auth('gapFinder.aiUsage.update')
export class GapFinderUpdateAiUsageByIdController {
  constructor(private readonly handler: GapFinderUpdateAiUsageByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ai-usage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAiUsageDto,
  })
  async main(
    @Body() payload: GapFinderUpdateAiUsageByIdDto,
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
