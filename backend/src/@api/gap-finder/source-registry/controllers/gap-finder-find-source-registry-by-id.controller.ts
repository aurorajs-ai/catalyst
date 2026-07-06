/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistryDto } from '@api/gap-finder/source-registry';
import { GapFinderFindSourceRegistryByIdHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registry/find')
@Auth('gapFinder.sourceRegistry.get')
export class GapFinderFindSourceRegistryByIdController {
  constructor(private readonly handler: GapFinderFindSourceRegistryByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find source-registry by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderSourceRegistryDto,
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
