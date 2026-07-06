/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import {
  GapFinderSpecialSituationDto,
  GapFinderUpdateSpecialSituationByIdDto,
} from '@api/gap-finder/special-situation';
import { GapFinderUpdateSpecialSituationByIdHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situation/update')
@Auth('gapFinder.specialSituation.update')
export class GapFinderUpdateSpecialSituationByIdController {
  constructor(private readonly handler: GapFinderUpdateSpecialSituationByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update special-situation by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderSpecialSituationDto,
  })
  async main(
    @Body() payload: GapFinderUpdateSpecialSituationByIdDto,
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
