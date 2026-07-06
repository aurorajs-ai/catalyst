/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituationDto } from '@api/gap-finder/special-situation';
import { GapFinderDeleteSpecialSituationByIdHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situation/delete')
@Auth('gapFinder.specialSituation.delete')
export class GapFinderDeleteSpecialSituationByIdController {
  constructor(private readonly handler: GapFinderDeleteSpecialSituationByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete special-situation by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderSpecialSituationDto,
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
