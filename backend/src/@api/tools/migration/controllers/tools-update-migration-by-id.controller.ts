/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigrationDto, ToolsUpdateMigrationByIdDto } from '@api/tools/migration/index.js';
import { ToolsUpdateMigrationByIdHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migration/update')
@Auth('tools.migration.update')
export class ToolsUpdateMigrationByIdController {
  constructor(private readonly handler: ToolsUpdateMigrationByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update migration by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsMigrationDto,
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
