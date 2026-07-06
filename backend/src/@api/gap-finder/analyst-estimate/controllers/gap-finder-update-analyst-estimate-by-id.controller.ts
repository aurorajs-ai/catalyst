/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import {
  GapFinderAnalystEstimateDto,
  GapFinderUpdateAnalystEstimateByIdDto,
} from '@api/gap-finder/analyst-estimate';
import { GapFinderUpdateAnalystEstimateByIdHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimate/update')
@Auth('gapFinder.analystEstimate.update')
export class GapFinderUpdateAnalystEstimateByIdController {
  constructor(private readonly handler: GapFinderUpdateAnalystEstimateByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update analyst-estimate by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAnalystEstimateDto,
  })
  async main(
    @Body() payload: GapFinderUpdateAnalystEstimateByIdDto,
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
