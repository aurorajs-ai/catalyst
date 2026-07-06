/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderFindDecisionByIdHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decision/find')
@Auth('gapFinder.decision.get')
export class GapFinderFindDecisionByIdController {
  constructor(private readonly handler: GapFinderFindDecisionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find decision by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderDecisionDto,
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
