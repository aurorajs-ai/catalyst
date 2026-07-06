/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRunDto } from '@api/gap-finder/backtest-run';
import { GapFinderDeleteBacktestRunByIdHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-run/delete')
@Auth('gapFinder.backtestRun.delete')
export class GapFinderDeleteBacktestRunByIdController {
  constructor(private readonly handler: GapFinderDeleteBacktestRunByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete backtest-run by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderBacktestRunDto,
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
