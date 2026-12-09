/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItemDto } from '@api/fixture/stateful-item/index.js';
import { FixtureGetStatefulItemsHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-items/get')
@Auth('fixture.statefulItem.get')
export class FixtureGetStatefulItemsController {
  constructor(private readonly handler: FixtureGetStatefulItemsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get stateful-items according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [FixtureStatefulItemDto],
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
