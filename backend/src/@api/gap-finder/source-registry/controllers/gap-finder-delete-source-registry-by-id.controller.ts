/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistryDto } from '@api/gap-finder/source-registry';
import { GapFinderDeleteSourceRegistryByIdHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] source-registry')
@Controller('gap-finder/source-registry/delete')
@Auth('gapFinder.sourceRegistry.delete')
export class GapFinderDeleteSourceRegistryByIdController {
  constructor(private readonly handler: GapFinderDeleteSourceRegistryByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete source-registry by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderSourceRegistryDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
