/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantineDto } from '@api/gap-finder/ingestion-quarantine';
import { GapFinderGetIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantines/get')
@Auth('gapFinder.ingestionQuarantine.get')
export class GapFinderGetIngestionQuarantinesController {
  constructor(private readonly handler: GapFinderGetIngestionQuarantinesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get ingestion-quarantines according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderIngestionQuarantineDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
