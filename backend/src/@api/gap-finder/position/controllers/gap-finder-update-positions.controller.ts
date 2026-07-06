/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPositionDto, GapFinderUpdatePositionsDto } from '@api/gap-finder/position';
import { GapFinderUpdatePositionsHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/positions/update')
@Auth('gapFinder.position.update')
export class GapFinderUpdatePositionsController {
  constructor(private readonly handler: GapFinderUpdatePositionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update positions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderPositionDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdatePositionsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
