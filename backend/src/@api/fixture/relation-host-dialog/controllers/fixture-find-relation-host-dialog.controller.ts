/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialogDto } from '@api/fixture/relation-host-dialog/index.js';
import { FixtureFindRelationHostDialogHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialog/find')
@Auth('fixture.relationHostDialog.get')
export class FixtureFindRelationHostDialogController {
  constructor(private readonly handler: FixtureFindRelationHostDialogHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find relation-host-dialog according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: FixtureRelationHostDialogDto,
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
