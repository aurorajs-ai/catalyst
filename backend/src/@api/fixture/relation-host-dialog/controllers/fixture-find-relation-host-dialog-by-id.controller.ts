/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialogDto } from '@api/fixture/relation-host-dialog/index.js';
import { FixtureFindRelationHostDialogByIdHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialog/find')
@Auth('fixture.relationHostDialog.get')
export class FixtureFindRelationHostDialogByIdController {
  constructor(private readonly handler: FixtureFindRelationHostDialogByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find relation-host-dialog by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FixtureRelationHostDialogDto,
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
