/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistryDto } from '@api/gap-finder/source-registry';
import { GapFinderDeleteSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registries/delete')
@Auth('gapFinder.sourceRegistry.delete')
export class GapFinderDeleteSourceRegistriesController {
  constructor(private readonly handler: GapFinderDeleteSourceRegistriesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete source-registries in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderSourceRegistryDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
