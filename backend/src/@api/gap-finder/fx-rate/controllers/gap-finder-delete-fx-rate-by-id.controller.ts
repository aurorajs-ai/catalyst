/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRateDto } from '@api/gap-finder/fx-rate';
import { GapFinderDeleteFxRateByIdHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rate/delete')
@Auth('gapFinder.fxRate.delete')
export class GapFinderDeleteFxRateByIdController {
  constructor(private readonly handler: GapFinderDeleteFxRateByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete fx-rate by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderFxRateDto,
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
