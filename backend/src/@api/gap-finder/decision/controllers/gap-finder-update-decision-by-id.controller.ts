/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecisionDto, GapFinderUpdateDecisionByIdDto } from '@api/gap-finder/decision';
import { GapFinderUpdateDecisionByIdHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decision/update')
@Auth('gapFinder.decision.update')
export class GapFinderUpdateDecisionByIdController {
  constructor(private readonly handler: GapFinderUpdateDecisionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update decision by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderDecisionDto,
  })
  async main(
    @Body() payload: GapFinderUpdateDecisionByIdDto,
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
