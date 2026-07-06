/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPositionDto } from '@api/gap-finder/position';
import { GapFinderDeletePositionByIdHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/position/delete')
@Auth('gapFinder.position.delete')
export class GapFinderDeletePositionByIdController {
  constructor(private readonly handler: GapFinderDeletePositionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderPositionDto,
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
