/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantineDto } from '@api/gap-finder/ingestion-quarantine';
import { GapFinderFindIngestionQuarantineHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantine/find')
@Auth('gapFinder.ingestionQuarantine.get')
export class GapFinderFindIngestionQuarantineController {
  constructor(private readonly handler: GapFinderFindIngestionQuarantineHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ingestion-quarantine according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderIngestionQuarantineDto,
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
