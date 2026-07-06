/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPositionDto, GapFinderUpdatePositionByIdDto } from '@api/gap-finder/position';
import { GapFinderUpdatePositionByIdHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/position/update')
@Auth('gapFinder.position.update')
export class GapFinderUpdatePositionByIdController {
  constructor(private readonly handler: GapFinderUpdatePositionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderPositionDto,
  })
  async main(
    @Body() payload: GapFinderUpdatePositionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
