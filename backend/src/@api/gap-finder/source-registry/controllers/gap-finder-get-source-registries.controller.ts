/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistryDto } from '@api/gap-finder/source-registry';
import { GapFinderGetSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registries/get')
@Auth('gapFinder.sourceRegistry.get')
export class GapFinderGetSourceRegistriesController {
  constructor(private readonly handler: GapFinderGetSourceRegistriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get source-registries according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderSourceRegistryDto],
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
