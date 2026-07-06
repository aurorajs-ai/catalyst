/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import {
  GapFinderBacktestResultDto,
  GapFinderCreateBacktestResultDto,
} from '@api/gap-finder/backtest-result';
import { GapFinderCreateBacktestResultHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-result/create')
@Auth('gapFinder.backtestResult.create')
export class GapFinderCreateBacktestResultController {
  constructor(private readonly handler: GapFinderCreateBacktestResultHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create backtest-result' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderBacktestResultDto,
  })
  async main(
    @Body() payload: GapFinderCreateBacktestResultDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
