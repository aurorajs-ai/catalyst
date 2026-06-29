/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsCreateMigrationDto, ToolsMigrationDto } from '@api/tools/migration';
import { ToolsCreateMigrationsHandler } from '@app/tools/migration';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migrations/create')
@Auth('tools.migration.create')
export class ToolsCreateMigrationsController {
  constructor(private readonly handler: ToolsCreateMigrationsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create migrations in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsMigrationDto],
  })
  @ApiBody({ type: [ToolsCreateMigrationDto] })
  async main(@Body() payload: ToolsCreateMigrationDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
