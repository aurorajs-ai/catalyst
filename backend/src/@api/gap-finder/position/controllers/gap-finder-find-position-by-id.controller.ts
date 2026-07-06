/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPositionDto } from '@api/gap-finder/position';
import { GapFinderFindPositionByIdHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/position/find')
@Auth('gapFinder.position.get')
export class GapFinderFindPositionByIdController {
  constructor(private readonly handler: GapFinderFindPositionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderPositionDto,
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
