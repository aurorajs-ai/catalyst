/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import {
  GapFinderBacktestResultDto,
  GapFinderUpdateBacktestResultByIdDto,
} from '@api/gap-finder/backtest-result';
import { GapFinderUpdateBacktestResultByIdHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-result/update')
@Auth('gapFinder.backtestResult.update')
export class GapFinderUpdateBacktestResultByIdController {
  constructor(private readonly handler: GapFinderUpdateBacktestResultByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update backtest-result by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderBacktestResultDto,
  })
  async main(
    @Body() payload: GapFinderUpdateBacktestResultByIdDto,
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
