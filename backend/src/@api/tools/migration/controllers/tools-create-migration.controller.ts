/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsCreateMigrationDto, ToolsMigrationDto } from '@api/tools/migration';
import { ToolsCreateMigrationHandler } from '@app/tools/migration';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migration/create')
@Auth('tools.migration.create')
export class ToolsCreateMigrationController {
  constructor(private readonly handler: ToolsCreateMigrationHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create migration' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsMigrationDto,
  })
  async main(@Body() payload: ToolsCreateMigrationDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
