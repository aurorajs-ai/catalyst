/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResultDto } from '@api/gap-finder/backtest-result';
import { GapFinderDeleteBacktestResultByIdHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-result/delete')
@Auth('gapFinder.backtestResult.delete')
export class GapFinderDeleteBacktestResultByIdController {
  constructor(private readonly handler: GapFinderDeleteBacktestResultByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete backtest-result by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderBacktestResultDto,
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
