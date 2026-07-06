/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderGetDecisionsHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decisions/get')
@Auth('gapFinder.decision.get')
export class GapFinderGetDecisionsController {
  constructor(private readonly handler: GapFinderGetDecisionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get decisions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderDecisionDto],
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
