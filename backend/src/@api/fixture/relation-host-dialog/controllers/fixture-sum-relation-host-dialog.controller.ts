/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureSumRelationHostDialogHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialog/sum')
@Auth('fixture.relationHostDialog.get')
export class FixtureSumRelationHostDialogController {
  constructor(private readonly handler: FixtureSumRelationHostDialogHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Sum a column of relation-host-dialogs according to query' })
  @ApiOkResponse({ description: 'The column has been summed successfully.', type: Number })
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
