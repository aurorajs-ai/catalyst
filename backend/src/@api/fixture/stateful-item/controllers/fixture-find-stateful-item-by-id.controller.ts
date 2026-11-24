/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItemDto } from '@api/fixture/stateful-item/index.js';
import { FixtureFindStatefulItemByIdHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-item/find')
@Auth('fixture.statefulItem.get')
export class FixtureFindStatefulItemByIdController {
  constructor(private readonly handler: FixtureFindStatefulItemByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find stateful-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FixtureStatefulItemDto,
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
