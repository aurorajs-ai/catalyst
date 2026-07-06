/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantineDto } from '@api/gap-finder/ingestion-quarantine';
import { GapFinderFindIngestionQuarantineByIdHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantine/find')
@Auth('gapFinder.ingestionQuarantine.get')
export class GapFinderFindIngestionQuarantineByIdController {
  constructor(private readonly handler: GapFinderFindIngestionQuarantineByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ingestion-quarantine by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderIngestionQuarantineDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
