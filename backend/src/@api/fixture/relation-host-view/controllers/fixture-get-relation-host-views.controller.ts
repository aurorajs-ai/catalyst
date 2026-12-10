/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { FixtureGetRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-views/get')
@Auth('fixture.relationHostView.get')
export class FixtureGetRelationHostViewsController {
  constructor(private readonly handler: FixtureGetRelationHostViewsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get relation-host-views according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [FixtureRelationHostViewDto],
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
