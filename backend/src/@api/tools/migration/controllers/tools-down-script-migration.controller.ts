/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsUpdateMigrationByIdDto } from '@api/tools/migration';
import { ToolsDownScriptMigrationHandler } from '@app/tools/migration';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migration/down-script')
@Auth('tools.migration.update')
export class ToolsDownScriptMigrationController {
  constructor(private readonly handler: ToolsDownScriptMigrationHandler) {}

  @Post()
  @ApiOperation({ summary: 'down-script migration' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateMigrationByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
