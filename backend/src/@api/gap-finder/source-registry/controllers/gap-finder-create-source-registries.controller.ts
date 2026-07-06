/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import {
  GapFinderCreateSourceRegistryDto,
  GapFinderSourceRegistryDto,
} from '@api/gap-finder/source-registry';
import { GapFinderCreateSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registries/create')
@Auth('gapFinder.sourceRegistry.create')
export class GapFinderCreateSourceRegistriesController {
  constructor(private readonly handler: GapFinderCreateSourceRegistriesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create source-registries in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderSourceRegistryDto],
  })
  @ApiBody({ type: [GapFinderCreateSourceRegistryDto] })
  async main(
    @Body() payload: GapFinderCreateSourceRegistryDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
