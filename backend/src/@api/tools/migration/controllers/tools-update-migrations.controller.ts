/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigrationDto, ToolsUpdateMigrationsDto } from '@api/tools/migration/index.js';
import { ToolsUpdateMigrationsHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migrations/update')
@Auth('tools.migration.update')
export class ToolsUpdateMigrationsController {
  constructor(private readonly handler: ToolsUpdateMigrationsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update migrations' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsMigrationDto,
  })
  async main(
    @Body('payload') payload: ToolsUpdateMigrationsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
