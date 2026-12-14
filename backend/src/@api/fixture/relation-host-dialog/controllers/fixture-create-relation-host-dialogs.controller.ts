/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureCreateRelationHostDialogDto,
  FixtureRelationHostDialogDto,
} from '@api/fixture/relation-host-dialog/index.js';
import { FixtureCreateRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialogs/create')
@Auth('fixture.relationHostDialog.create')
export class FixtureCreateRelationHostDialogsController {
  constructor(private readonly handler: FixtureCreateRelationHostDialogsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create relation-host-dialogs in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FixtureRelationHostDialogDto],
  })
  @ApiBody({ type: [FixtureCreateRelationHostDialogDto] })
  async main(
    @Body() payload: FixtureCreateRelationHostDialogDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
