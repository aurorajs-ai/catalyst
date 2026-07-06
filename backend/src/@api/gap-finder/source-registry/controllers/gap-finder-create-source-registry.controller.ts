/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import {
  GapFinderCreateSourceRegistryDto,
  GapFinderSourceRegistryDto,
} from '@api/gap-finder/source-registry';
import { GapFinderCreateSourceRegistryHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registry/create')
@Auth('gapFinder.sourceRegistry.create')
export class GapFinderCreateSourceRegistryController {
  constructor(private readonly handler: GapFinderCreateSourceRegistryHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create source-registry' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderSourceRegistryDto,
  })
  async main(
    @Body() payload: GapFinderCreateSourceRegistryDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
