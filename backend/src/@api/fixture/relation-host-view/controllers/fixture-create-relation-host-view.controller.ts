/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import {
  FixtureCreateRelationHostViewDto,
  FixtureRelationHostViewDto,
} from '@api/fixture/relation-host-view/index.js';
import { FixtureCreateRelationHostViewHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-view/create')
@Auth('fixture.relationHostView.create')
export class FixtureCreateRelationHostViewController {
  constructor(private readonly handler: FixtureCreateRelationHostViewHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create relation-host-view' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureRelationHostViewDto,
  })
  async main(
    @Body() payload: FixtureCreateRelationHostViewDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
