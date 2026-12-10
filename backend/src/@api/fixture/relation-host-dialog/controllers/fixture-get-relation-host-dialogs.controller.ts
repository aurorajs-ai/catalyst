/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialogDto } from '@api/fixture/relation-host-dialog/index.js';
import { FixtureGetRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialogs/get')
@Auth('fixture.relationHostDialog.get')
export class FixtureGetRelationHostDialogsController {
  constructor(private readonly handler: FixtureGetRelationHostDialogsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get relation-host-dialogs according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [FixtureRelationHostDialogDto],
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
