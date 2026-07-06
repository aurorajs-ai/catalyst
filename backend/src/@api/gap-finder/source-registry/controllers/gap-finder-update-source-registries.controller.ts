/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import {
  GapFinderSourceRegistryDto,
  GapFinderUpdateSourceRegistriesDto,
} from '@api/gap-finder/source-registry';
import { GapFinderUpdateSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registries/update')
@Auth('gapFinder.sourceRegistry.update')
export class GapFinderUpdateSourceRegistriesController {
  constructor(private readonly handler: GapFinderUpdateSourceRegistriesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update source-registries' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderSourceRegistryDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateSourceRegistriesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
