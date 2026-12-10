/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureMinRelationHostViewHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-view/min')
@Auth('fixture.relationHostView.get')
export class FixtureMinRelationHostViewController {
  constructor(private readonly handler: FixtureMinRelationHostViewHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Min a column of relation-host-views according to query' })
  @ApiOkResponse({ description: 'The column minimum has been found successfully.', type: Number })
  @ApiQuery({ name: 'field', type: String })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('field') field: string,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
