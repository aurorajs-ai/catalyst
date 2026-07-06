/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPositionDto } from '@api/gap-finder/position';
import { GapFinderFindPositionHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/position/find')
@Auth('gapFinder.position.get')
export class GapFinderFindPositionController {
  constructor(private readonly handler: GapFinderFindPositionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find position according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderPositionDto,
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
