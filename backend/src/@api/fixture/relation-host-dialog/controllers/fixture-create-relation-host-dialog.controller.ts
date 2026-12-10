/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureCreateRelationHostDialogDto,
  FixtureRelationHostDialogDto,
} from '@api/fixture/relation-host-dialog/index.js';
import { FixtureCreateRelationHostDialogHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialog/create')
@Auth('fixture.relationHostDialog.create')
export class FixtureCreateRelationHostDialogController {
  constructor(private readonly handler: FixtureCreateRelationHostDialogHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create relation-host-dialog' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureRelationHostDialogDto,
  })
  async main(
    @Body() payload: FixtureCreateRelationHostDialogDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
